/**
 * Module 08 - Real-Time WebRTC Communication (MeetWebRTC)
 * P2P mesh WebRTC connections, media management, screen sharing, and active speaker detection.
 */
class MeetWebRTC {
    constructor(options) {
        this.localPeerId = options.localPeerId;
        this.sendSignal = options.sendSignal;

        this.onRemoteStream = options.onRemoteStream || (() => {});
        this.onPeerDisconnected = options.onPeerDisconnected || (() => {});
        this.onActiveSpeakerChange = options.onActiveSpeakerChange || (() => {});
        this.onLocalStreamChange = options.onLocalStreamChange || (() => {});
        this.onScreenShareEnded = options.onScreenShareEnded || (() => {});

        this.iceServers = [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' },
        ];

        this.localStream = new MediaStream();
        this.screenStream = null;
        this.isScreenSharing = false;
        this.micOn = true;
        this.camOn = true;

        this.audioDeviceId = options.audioDeviceId || '';
        this.videoDeviceId = options.videoDeviceId || '';
        this.facingMode = 'user';

        /** @type {Map<string, object>} */
        this.peers = new Map();

        // Web Audio API Active Speaker Detection
        this.audioContext = null;
        /** @type {Map<string, { source: MediaStreamAudioSourceNode, analyser: AnalyserNode, data: Uint8Array }>} */
        this.analysers = new Map();
        this.speakerTimer = null;
        this.speakingPeers = new Set();
    }

    /**
     * Initialize camera and microphone tracks via getUserMedia().
     */
    async initLocalMedia(opts = {}) {
        if (typeof opts.micOn === 'boolean') this.micOn = opts.micOn;
        if (typeof opts.camOn === 'boolean') this.camOn = opts.camOn;
        if (opts.audioDeviceId !== undefined) this.audioDeviceId = opts.audioDeviceId;
        if (opts.videoDeviceId !== undefined) this.videoDeviceId = opts.videoDeviceId;

        this._stopStream(this.localStream);
        this.localStream = new MediaStream();

        const result = { hasAudio: false, hasVideo: false, error: null };

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            result.error = 'MediaDevices API unavailable. HTTPS or localhost is required.';
            this.micOn = false;
            this.camOn = false;
            this.onLocalStreamChange(this.getActiveLocalStream());
            return result;
        }

        const audioConstraint = this.audioDeviceId
            ? { deviceId: { ideal: this.audioDeviceId }, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
            : { echoCancellation: true, noiseSuppression: true, autoGainControl: true };

        const videoConstraint = this.videoDeviceId
            ? { deviceId: { ideal: this.videoDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
            : { facingMode: { ideal: this.facingMode }, width: { ideal: 1280 }, height: { ideal: 720 } };

        try {
            const combined = await navigator.mediaDevices.getUserMedia({
                audio: audioConstraint,
                video: videoConstraint,
            });
            combined.getTracks().forEach((track) => this.localStream.addTrack(track));
            result.hasAudio = this.localStream.getAudioTracks().length > 0;
            result.hasVideo = this.localStream.getVideoTracks().length > 0;
        } catch (err) {
            // Try audio-only and video-only separately so partial hardware still works
            try {
                const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: audioConstraint, video: false });
                audioOnly.getAudioTracks().forEach((t) => this.localStream.addTrack(t));
                result.hasAudio = this.localStream.getAudioTracks().length > 0;
            } catch (_) {
                // no mic available
            }

            try {
                const videoOnly = await navigator.mediaDevices.getUserMedia({ audio: false, video: videoConstraint });
                videoOnly.getVideoTracks().forEach((t) => this.localStream.addTrack(t));
                result.hasVideo = this.localStream.getVideoTracks().length > 0;
            } catch (_) {
                // no camera available
            }

            if (!result.hasAudio && !result.hasVideo) {
                result.error = err.message || 'Camera and microphone access denied or unavailable.';
            }
        }

        if (!result.hasAudio) this.micOn = false;
        if (!result.hasVideo) this.camOn = false;

        this.localStream.getAudioTracks().forEach((t) => {
            t.enabled = this.micOn;
        });
        this.localStream.getVideoTracks().forEach((t) => {
            t.enabled = this.camOn;
        });

        this._attachAnalyser(this.localPeerId, this.localStream);
        this.startActiveSpeakerDetection();
        this.onLocalStreamChange(this.getActiveLocalStream());

        return result;
    }

    /**
     * Returns the stream to display for the local participant (screen share if active, else camera+mic).
     */
    getActiveLocalStream() {
        const composed = new MediaStream();
        if (this.isScreenSharing && this.screenStream) {
            this.screenStream.getVideoTracks().forEach((t) => composed.addTrack(t));
        } else if (this.localStream) {
            this.localStream.getVideoTracks().forEach((t) => composed.addTrack(t));
        }
        if (this.localStream) {
            this.localStream.getAudioTracks().forEach((t) => composed.addTrack(t));
        }
        return composed;
    }

    async toggleMic(enabled) {
        this.micOn = Boolean(enabled);
        let audioTracks = this.localStream.getAudioTracks();

        if (this.micOn && audioTracks.length === 0 && navigator.mediaDevices?.getUserMedia) {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    audio: this.audioDeviceId
                        ? { deviceId: { ideal: this.audioDeviceId }, echoCancellation: true, noiseSuppression: true }
                        : { echoCancellation: true, noiseSuppression: true },
                    video: false,
                });
                const newTrack = stream.getAudioTracks()[0];
                if (newTrack) {
                    this.localStream.addTrack(newTrack);
                    await this._replaceOrAddTrackForAllPeers('audio', newTrack);
                    this._attachAnalyser(this.localPeerId, this.localStream);
                    audioTracks = [newTrack];
                }
            } catch (err) {
                this.micOn = false;
                return false;
            }
        }

        audioTracks.forEach((track) => {
            track.enabled = this.micOn;
        });
        return this.micOn;
    }

    async toggleCam(enabled) {
        this.camOn = Boolean(enabled);
        let videoTracks = this.localStream.getVideoTracks();

        if (this.camOn && videoTracks.length === 0 && navigator.mediaDevices?.getUserMedia) {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    audio: false,
                    video: this.videoDeviceId
                        ? { deviceId: { ideal: this.videoDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
                        : { width: { ideal: 1280 }, height: { ideal: 720 } },
                });
                const newTrack = stream.getVideoTracks()[0];
                if (newTrack) {
                    this.localStream.addTrack(newTrack);
                    if (!this.isScreenSharing) {
                        await this._replaceOrAddTrackForAllPeers('video', newTrack);
                    }
                    videoTracks = [newTrack];
                }
            } catch (err) {
                this.camOn = false;
                return false;
            }
        }

        videoTracks.forEach((track) => {
            track.enabled = this.camOn;
        });
        this.onLocalStreamChange(this.getActiveLocalStream());
        return this.camOn;
    }

    async switchAudioDevice(deviceId) {
        this.audioDeviceId = deviceId || '';
        if (!navigator.mediaDevices?.getUserMedia) return false;

        try {
            const newStream = await navigator.mediaDevices.getUserMedia({
                audio: this.audioDeviceId
                    ? { deviceId: { exact: this.audioDeviceId }, echoCancellation: true, noiseSuppression: true }
                    : { echoCancellation: true, noiseSuppression: true },
                video: false,
            });
            const newTrack = newStream.getAudioTracks()[0];
            if (!newTrack) return false;
            newTrack.enabled = this.micOn;

            this.localStream.getAudioTracks().forEach((oldTrack) => {
                this.localStream.removeTrack(oldTrack);
                oldTrack.stop();
            });
            this.localStream.addTrack(newTrack);

            await this._replaceOrAddTrackForAllPeers('audio', newTrack);
            this._attachAnalyser(this.localPeerId, this.localStream);
            this.onLocalStreamChange(this.getActiveLocalStream());
            return true;
        } catch (err) {
            console.warn('Failed to switch audio device:', err);
            return false;
        }
    }

    async switchVideoDevice(deviceId) {
        this.videoDeviceId = deviceId || '';
        if (!navigator.mediaDevices?.getUserMedia) return false;

        try {
            const newStream = await navigator.mediaDevices.getUserMedia({
                audio: false,
                video: this.videoDeviceId
                    ? { deviceId: { exact: this.videoDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
                    : { width: { ideal: 1280 }, height: { ideal: 720 } },
            });
            const newTrack = newStream.getVideoTracks()[0];
            if (!newTrack) return false;
            newTrack.enabled = this.camOn;

            this.localStream.getVideoTracks().forEach((oldTrack) => {
                this.localStream.removeTrack(oldTrack);
                oldTrack.stop();
            });
            this.localStream.addTrack(newTrack);

            if (!this.isScreenSharing) {
                await this._replaceOrAddTrackForAllPeers('video', newTrack);
                this.onLocalStreamChange(this.getActiveLocalStream());
            }
            return true;
        } catch (err) {
            console.warn('Failed to switch video device:', err);
            return false;
        }
    }

    canScreenShare() {
        return Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function');
    }

    async hasMultipleCameras() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
            return false;
        }
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            return devices.filter((d) => d.kind === 'videoinput').length > 1;
        } catch (_) {
            return false;
        }
    }

    async flipCamera() {
        if (!navigator.mediaDevices?.getUserMedia) return { success: false, facingMode: this.facingMode };

        const nextFacing = this.facingMode === 'user' ? 'environment' : 'user';
        let newTrack = null;

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: false,
                video: { facingMode: { exact: nextFacing }, width: { ideal: 1280 }, height: { ideal: 720 } },
            });
            newTrack = stream.getVideoTracks()[0] || null;
        } catch (_) {
            // Fallback: cycle through enumerated videoinput devices (works on tablets/laptops with 2+ webcams)
            try {
                const devices = await navigator.mediaDevices.enumerateDevices();
                const cams = devices.filter((d) => d.kind === 'videoinput');
                if (cams.length > 1) {
                    const currentTrack = this.localStream.getVideoTracks()[0];
                    const currentId = currentTrack?.getSettings?.().deviceId || this.videoDeviceId;
                    const curIdx = cams.findIndex((c) => c.deviceId === currentId);
                    const nextCam = cams[(curIdx + 1) % cams.length];
                    const ok = await this.switchVideoDevice(nextCam.deviceId);
                    if (ok) {
                        this.facingMode = nextFacing;
                        return { success: true, facingMode: this.facingMode };
                    }
                }
            } catch (fallbackErr) {
                console.warn('Camera flip fallback failed:', fallbackErr);
            }
            return { success: false, facingMode: this.facingMode };
        }

        if (!newTrack) {
            return { success: false, facingMode: this.facingMode };
        }

        this.facingMode = nextFacing;
        this.videoDeviceId = newTrack.getSettings?.().deviceId || '';
        newTrack.enabled = this.camOn;

        this.localStream.getVideoTracks().forEach((oldTrack) => {
            this.localStream.removeTrack(oldTrack);
            oldTrack.stop();
        });
        this.localStream.addTrack(newTrack);

        if (!this.isScreenSharing) {
            await this._replaceOrAddTrackForAllPeers('video', newTrack);
            this.onLocalStreamChange(this.getActiveLocalStream());
        }
        return { success: true, facingMode: this.facingMode };
    }

    async startScreenShare() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
            throw new Error('Screen sharing is not supported in this browser.');
        }

        const displayStream = await navigator.mediaDevices.getDisplayMedia({
            video: { cursor: 'always' },
            audio: false,
        });

        const screenTrack = displayStream.getVideoTracks()[0];
        if (!screenTrack) {
            displayStream.getTracks().forEach((t) => t.stop());
            throw new Error('No screen video track available.');
        }

        this.screenStream = displayStream;
        this.isScreenSharing = true;

        screenTrack.onended = () => {
            if (this.isScreenSharing) {
                this.stopScreenShare(true);
            }
        };

        await this._replaceOrAddTrackForAllPeers('video', screenTrack);
        this.onLocalStreamChange(this.getActiveLocalStream());
        return displayStream;
    }

    async stopScreenShare(endedByBrowser = false) {
        if (!this.isScreenSharing && !this.screenStream) return;

        this.isScreenSharing = false;
        if (this.screenStream) {
            this.screenStream.getTracks().forEach((t) => {
                t.onended = null;
                t.stop();
            });
            this.screenStream = null;
        }

        const camTrack = this.localStream.getVideoTracks()[0] || null;
        if (camTrack) {
            camTrack.enabled = this.camOn;
            await this._replaceOrAddTrackForAllPeers('video', camTrack);
        } else {
            // Clear screen video track on senders if no camera exists
            for (const peer of this.peers.values()) {
                const videoSender = peer.pc.getSenders().find((s) => s.track && s.track.kind === 'video');
                if (videoSender) {
                    await videoSender.replaceTrack(null).catch(() => {});
                }
            }
        }

        this.onLocalStreamChange(this.getActiveLocalStream());
        if (endedByBrowser) {
            this.onScreenShareEnded();
        }
    }

    async _replaceOrAddTrackForAllPeers(kind, newTrack) {
        for (const [remotePeerId, peer] of this.peers.entries()) {
            const pc = peer.pc;
            const senders = pc.getSenders();
            let targetSender = senders.find((s) => s.track && s.track.kind === kind);

            if (!targetSender) {
                const transceivers = pc.getTransceivers ? pc.getTransceivers() : [];
                const matchingTransceiver = transceivers.find(
                    (tr) => tr.receiver && tr.receiver.track && tr.receiver.track.kind === kind
                );
                if (matchingTransceiver) {
                    if (matchingTransceiver.direction === 'recvonly' || matchingTransceiver.direction === 'inactive') {
                        matchingTransceiver.direction = 'sendrecv';
                    }
                    targetSender = matchingTransceiver.sender;
                }
            }

            if (targetSender) {
                try {
                    await targetSender.replaceTrack(newTrack);
                } catch (err) {
                    console.warn(`replaceTrack(${kind}) failed for ${remotePeerId}:`, err);
                }
            } else {
                try {
                    pc.addTrack(newTrack, this.getActiveLocalStream());
                } catch (err) {
                    console.warn(`addTrack(${kind}) failed for ${remotePeerId}:`, err);
                }
            }
        }
    }

    /**
     * Synchronize mesh peer connections with the current participant list.
     */
    syncPeers(participants) {
        const activeIds = new Set();

        for (const p of participants) {
            if (!p || !p.peerId || p.peerId === this.localPeerId) continue;
            activeIds.add(p.peerId);
            if (!this.peers.has(p.peerId)) {
                // Deterministic polite/impolite assignment avoids offer glare
                const shouldInitiate = this.localPeerId > p.peerId;
                this.connectToPeer(p.peerId, shouldInitiate);
            }
        }

        for (const peerId of Array.from(this.peers.keys())) {
            if (!activeIds.has(peerId)) {
                this.disconnectPeer(peerId);
            }
        }
    }

    connectToPeer(remotePeerId, shouldInitiate = false) {
        if (this.peers.has(remotePeerId)) {
            return this.peers.get(remotePeerId);
        }

        const pc = new RTCPeerConnection({ iceServers: this.iceServers });
        const remoteStream = new MediaStream();
        const polite = this.localPeerId < remotePeerId;

        const peerObj = {
            peerId: remotePeerId,
            pc,
            stream: remoteStream,
            polite,
            makingOffer: false,
            ignoreOffer: false,
            isSettingRemoteAnswerPending: false,
            pendingCandidates: [],
            hasStartedNegotiation: false,
        };

        this.peers.set(remotePeerId, peerObj);

        // Attach current active tracks (audio + screen/camera video)
        const activeStream = this.getActiveLocalStream();
        const audioTrack = activeStream.getAudioTracks()[0] || null;
        const videoTrack = activeStream.getVideoTracks()[0] || null;

        if (audioTrack) {
            pc.addTrack(audioTrack, activeStream);
        } else {
            pc.addTransceiver('audio', { direction: 'recvonly' });
        }

        if (videoTrack) {
            pc.addTrack(videoTrack, activeStream);
        } else {
            pc.addTransceiver('video', { direction: 'recvonly' });
        }

        pc.onicecandidate = ({ candidate }) => {
            if (candidate) {
                this.sendSignal(remotePeerId, 'ice', candidate.toJSON ? candidate.toJSON() : candidate).catch(() => {});
            }
        };

        pc.ontrack = (event) => {
            if (event.streams && event.streams[0]) {
                event.streams[0].getTracks().forEach((track) => {
                    if (!remoteStream.getTracks().some((t) => t.id === track.id)) {
                        remoteStream.addTrack(track);
                    }
                });
            } else if (event.track) {
                if (!remoteStream.getTracks().some((t) => t.id === event.track.id)) {
                    remoteStream.addTrack(event.track);
                }
            }

            this._attachAnalyser(remotePeerId, remoteStream);
            this.onRemoteStream(remotePeerId, remoteStream);
        };

        pc.onnegotiationneeded = async () => {
            // Only let impolite peer auto-initiate the first offer, or either peer on subsequent renegotiations
            if (!shouldInitiate && !peerObj.hasStartedNegotiation && pc.signalingState === 'stable' && !pc.remoteDescription) {
                return;
            }
            await this._makeOffer(peerObj);
        };

        pc.oniceconnectionstatechange = () => {
            if (pc.iceConnectionState === 'failed') {
                if (typeof pc.restartIce === 'function') {
                    pc.restartIce();
                }
            }
        };

        pc.onconnectionstatechange = () => {
            if (pc.connectionState === 'closed') {
                this.disconnectPeer(remotePeerId);
            }
        };

        if (shouldInitiate) {
            setTimeout(() => {
                if (this.peers.has(remotePeerId) && !peerObj.hasStartedNegotiation && pc.signalingState === 'stable') {
                    this._makeOffer(peerObj);
                }
            }, 80);
        }

        return peerObj;
    }

    async _makeOffer(peerObj) {
        const { pc, peerId } = peerObj;
        if (peerObj.makingOffer) return;

        try {
            peerObj.makingOffer = true;
            peerObj.hasStartedNegotiation = true;
            const offer = await pc.createOffer();
            if (pc.signalingState !== 'stable') return;
            await pc.setLocalDescription(offer);
            await this.sendSignal(peerId, 'offer', {
                type: pc.localDescription.type,
                sdp: pc.localDescription.sdp,
            });
        } catch (err) {
            console.warn(`Offer creation failed for ${peerId}:`, err);
        } finally {
            peerObj.makingOffer = false;
        }
    }

    async handleSignal(signal) {
        if (!signal || !signal.from || signal.from === this.localPeerId) return;

        const remotePeerId = signal.from;
        let peerObj = this.peers.get(remotePeerId);
        if (!peerObj) {
            peerObj = this.connectToPeer(remotePeerId, false);
        }

        const { pc } = peerObj;

        try {
            if (signal.type === 'offer' || signal.type === 'answer') {
                const description = new RTCSessionDescription(signal.data);
                const readyForOffer =
                    !peerObj.makingOffer &&
                    (pc.signalingState === 'stable' || peerObj.isSettingRemoteAnswerPending);
                const offerCollision = description.type === 'offer' && !readyForOffer;

                peerObj.ignoreOffer = !peerObj.polite && offerCollision;
                if (peerObj.ignoreOffer) {
                    return;
                }

                peerObj.isSettingRemoteAnswerPending = description.type === 'answer';

                if (offerCollision && pc.signalingState !== 'stable') {
                    await Promise.all([
                        pc.setLocalDescription({ type: 'rollback' }),
                        pc.setRemoteDescription(description),
                    ]);
                } else {
                    await pc.setRemoteDescription(description);
                }

                peerObj.isSettingRemoteAnswerPending = false;
                peerObj.hasStartedNegotiation = true;

                // Flush queued ICE candidates now that remote description is set
                while (peerObj.pendingCandidates.length > 0) {
                    const queued = peerObj.pendingCandidates.shift();
                    await pc.addIceCandidate(new RTCIceCandidate(queued)).catch(() => {});
                }

                if (description.type === 'offer') {
                    const answer = await pc.createAnswer();
                    await pc.setLocalDescription(answer);
                    await this.sendSignal(remotePeerId, 'answer', {
                        type: pc.localDescription.type,
                        sdp: pc.localDescription.sdp,
                    });
                }
            } else if (signal.type === 'ice' || signal.type === 'candidate') {
                if (!signal.data) return;
                if (pc.remoteDescription && pc.remoteDescription.type) {
                    try {
                        await pc.addIceCandidate(new RTCIceCandidate(signal.data));
                    } catch (err) {
                        if (!peerObj.ignoreOffer) {
                            console.warn(`addIceCandidate error for ${remotePeerId}:`, err);
                        }
                    }
                } else {
                    peerObj.pendingCandidates.push(signal.data);
                }
            }
        } catch (err) {
            console.warn(`Error handling WebRTC signal (${signal.type}) from ${remotePeerId}:`, err);
        }
    }

    disconnectPeer(remotePeerId) {
        const peerObj = this.peers.get(remotePeerId);
        if (peerObj) {
            try {
                peerObj.pc.ontrack = null;
                peerObj.pc.onicecandidate = null;
                peerObj.pc.onnegotiationneeded = null;
                peerObj.pc.close();
            } catch (_) {
                // ignore
            }
            this.peers.delete(remotePeerId);
        }

        this._detachAnalyser(remotePeerId);
        this.speakingPeers.delete(remotePeerId);
        this.onPeerDisconnected(remotePeerId);
    }

    // ------------------------------------------------------------------
    // Active Speaker Detection (Web Audio API AnalyserNode)
    // ------------------------------------------------------------------

    _ensureAudioContext() {
        if (!this.audioContext) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                this.audioContext = new AudioCtx();
            }
        }
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume().catch(() => {});
        }
        return this.audioContext;
    }

    resumeAudioContext() {
        const ctx = this._ensureAudioContext();
        if (ctx && ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
        }
        if (this.localStream && this.localStream.getAudioTracks().length > 0 && !this.analysers.has(this.localPeerId)) {
            this._attachAnalyser(this.localPeerId, this.localStream);
        }
    }

    _attachAnalyser(peerId, stream) {
        if (!stream || stream.getAudioTracks().length === 0) return;

        const ctx = this._ensureAudioContext();
        if (!ctx) return;

        this._detachAnalyser(peerId);

        try {
            const audioOnlyStream = new MediaStream(stream.getAudioTracks());
            const source = ctx.createMediaStreamSource(audioOnlyStream);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 512;
            analyser.smoothingTimeConstant = 0.5;

            // Silent sink guarantees Chromium always pulls audio frames through the analyser
            const silentGain = ctx.createGain();
            silentGain.gain.value = 0;

            source.connect(analyser);
            analyser.connect(silentGain);
            silentGain.connect(ctx.destination);

            this.analysers.set(peerId, {
                source,
                analyser,
                silentGain,
                timeData: new Uint8Array(analyser.fftSize),
                lastSpokeAt: 0,
            });
        } catch (err) {
            // AudioContext may be blocked until user gesture; will retry on resumeAudioContext()
        }
    }

    _detachAnalyser(peerId) {
        const entry = this.analysers.get(peerId);
        if (entry) {
            try {
                entry.source.disconnect();
                entry.analyser.disconnect();
                if (entry.silentGain) entry.silentGain.disconnect();
            } catch (_) {
                // ignore
            }
            this.analysers.delete(peerId);
        }
    }

    startActiveSpeakerDetection() {
        if (this.speakerTimer) return;

        const RMS_THRESHOLD = 0.014;
        const HOLD_MS = 380;

        this.speakerTimer = setInterval(() => {
            if (this.audioContext && this.audioContext.state === 'suspended') {
                this.audioContext.resume().catch(() => {});
            }

            const now = Date.now();
            const speaking = new Set();
            let loudestPeerId = null;
            let maxRms = RMS_THRESHOLD;

            for (const [peerId, entry] of this.analysers.entries()) {
                if (peerId === this.localPeerId && !this.micOn) {
                    entry.lastSpokeAt = 0;
                    continue;
                }
                entry.analyser.getByteTimeDomainData(entry.timeData);
                let sumSquares = 0;
                for (let i = 0; i < entry.timeData.length; i++) {
                    const normalized = (entry.timeData[i] - 128) / 128;
                    sumSquares += normalized * normalized;
                }
                const rms = Math.sqrt(sumSquares / entry.timeData.length);

                if (rms > RMS_THRESHOLD) {
                    entry.lastSpokeAt = now;
                    speaking.add(peerId);
                    if (rms > maxRms) {
                        maxRms = rms;
                        loudestPeerId = peerId;
                    }
                } else if (now - entry.lastSpokeAt < HOLD_MS) {
                    speaking.add(peerId);
                }
            }

            this.speakingPeers = speaking;
            this.onActiveSpeakerChange(speaking, loudestPeerId);
        }, 120);
    }

    stopActiveSpeakerDetection() {
        if (this.speakerTimer) {
            clearInterval(this.speakerTimer);
            this.speakerTimer = null;
        }
        for (const peerId of Array.from(this.analysers.keys())) {
            this._detachAnalyser(peerId);
        }
        if (this.audioContext) {
            this.audioContext.close().catch(() => {});
            this.audioContext = null;
        }
    }

    _stopStream(stream) {
        if (!stream) return;
        stream.getTracks().forEach((track) => {
            try {
                track.stop();
            } catch (_) {
                // ignore
            }
        });
    }

    destroy() {
        this.stopActiveSpeakerDetection();
        for (const peerId of Array.from(this.peers.keys())) {
            this.disconnectPeer(peerId);
        }
        this._stopStream(this.screenStream);
        this.screenStream = null;
        this.isScreenSharing = false;
        this._stopStream(this.localStream);
        this.localStream = new MediaStream();
    }
}

window.MeetWebRTC = MeetWebRTC;
