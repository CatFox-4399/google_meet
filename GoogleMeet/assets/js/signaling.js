/**
 * Module 11 - JavaScript Signaling Client (MeetSignaling)
 * HTTP polling signaling client communicating with api/signal.php.
 */
class MeetSignaling {
    constructor(options) {
        this.roomCode = options.roomCode;
        this.peerId = options.peerId;
        this.apiUrl = options.apiUrl || 'api/signal.php';
        this.pollInterval = options.pollInterval || 750;

        this.state = {
            name: options.name || 'Google User',
            avatar: options.avatar || '',
            micOn: Boolean(options.micOn),
            camOn: Boolean(options.camOn),
            screenSharing: Boolean(options.screenSharing),
            handRaised: Boolean(options.handRaised),
        };
        this.avatarDirty = false;

        this.callbacks = options.callbacks || {};

        this.polling = false;
        this.pollTimer = null;
        this.inFlight = false;
        this.lastEventId = 0;
        this.processedEventIds = new Set();
        this.knownParticipantIds = new Set();
        this.hasJoined = false;
    }

    async _post(payload) {
        const res = await fetch(this.apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            cache: 'no-store',
        });

        const data = await res.json().catch(() => ({ success: false, error: 'Invalid JSON response' }));
        if (!res.ok || data.success === false) {
            throw new Error(data.error || `Signaling request failed (${res.status})`);
        }
        return data;
    }

    async join(initialState = {}) {
        Object.assign(this.state, initialState);

        const data = await this._post({
            action: 'join',
            room: this.roomCode,
            peerId: this.peerId,
            ...this.state,
        });

        this.hasJoined = true;
        this.lastEventId = Number(data.lastEventId || 0);

        const participants = Array.isArray(data.participants) ? data.participants : [];
        this.knownParticipantIds = new Set(participants.map((p) => p.peerId));

        if (this.callbacks.onParticipants) {
            this.callbacks.onParticipants(participants);
        }

        this.startPolling();
        return data;
    }

    startPolling() {
        if (this.polling) return;
        this.polling = true;
        this._scheduleNextPoll();
    }

    stopPolling() {
        this.polling = false;
        if (this.pollTimer) {
            clearTimeout(this.pollTimer);
            this.pollTimer = null;
        }
    }

    _scheduleNextPoll(delay = this.pollInterval) {
        if (!this.polling) return;
        if (this.pollTimer) {
            clearTimeout(this.pollTimer);
        }
        this.pollTimer = setTimeout(async () => {
            if (!this.polling) return;
            await this.heartbeat();
            this._scheduleNextPoll();
        }, delay);
    }

    async heartbeat() {
        if (!this.polling || this.inFlight) return;
        this.inFlight = true;

        try {
            const hbPayload = {
                action: 'heartbeat',
                room: this.roomCode,
                peerId: this.peerId,
                lastEventId: this.lastEventId,
                name: this.state.name,
                micOn: this.state.micOn,
                camOn: this.state.camOn,
                screenSharing: this.state.screenSharing,
                handRaised: this.state.handRaised,
            };
            if (this.avatarDirty) {
                hbPayload.avatar = this.state.avatar || '';
                this.avatarDirty = false;
            }
            const data = await this._post(hbPayload);

            if (typeof data.lastEventId === 'number' && data.lastEventId > this.lastEventId) {
                this.lastEventId = data.lastEventId;
            }

            if (Array.isArray(data.participants)) {
                this._reconcileParticipants(data.participants);
            }

            if (Array.isArray(data.signals) && data.signals.length > 0) {
                for (const sig of data.signals) {
                    if (this.callbacks.onSignal) {
                        this.callbacks.onSignal(sig);
                    }
                }
            }

            if (Array.isArray(data.events) && data.events.length > 0) {
                for (const evt of data.events) {
                    this._handleIncomingEvent(evt);
                }
            }
        } catch (err) {
            if (this.callbacks.onError) {
                this.callbacks.onError(err);
            }
        } finally {
            this.inFlight = false;
        }
    }

    _reconcileParticipants(participants) {
        const nextIds = new Set(participants.map((p) => p.peerId));

        for (const p of participants) {
            if (p.peerId !== this.peerId && !this.knownParticipantIds.has(p.peerId)) {
                if (this.callbacks.onUserJoined) {
                    this.callbacks.onUserJoined(p);
                }
            }
        }

        for (const oldId of this.knownParticipantIds) {
            if (oldId !== this.peerId && !nextIds.has(oldId)) {
                if (this.callbacks.onUserLeft) {
                    this.callbacks.onUserLeft(oldId);
                }
            }
        }

        this.knownParticipantIds = nextIds;

        if (this.callbacks.onParticipants) {
            this.callbacks.onParticipants(participants);
        }
    }

    _handleIncomingEvent(evt) {
        if (!evt || typeof evt.id === 'undefined') return;
        if (this.processedEventIds.has(evt.id)) return;

        this.processedEventIds.add(evt.id);
        if (this.processedEventIds.size > 400) {
            const first = this.processedEventIds.values().next().value;
            this.processedEventIds.delete(first);
        }

        if (evt.id > this.lastEventId) {
            this.lastEventId = evt.id;
        }

        if (this.callbacks.onEvent) {
            this.callbacks.onEvent(evt);
        }
    }

    updateState(partialState, syncImmediately = true) {
        if (Object.prototype.hasOwnProperty.call(partialState, 'avatar')) {
            this.avatarDirty = true;
        }
        Object.assign(this.state, partialState);
        if (syncImmediately && this.polling && !this.inFlight) {
            this._scheduleNextPoll(30);
        }
    }

    async sendSignal(toPeerId, signalType, data) {
        if (!this.hasJoined) return null;
        return this._post({
            action: 'signal',
            room: this.roomCode,
            peerId: this.peerId,
            to: toPeerId,
            signalType,
            data,
        });
    }

    async sendEvent(eventType, payload = {}) {
        if (!this.hasJoined) return null;
        const data = await this._post({
            action: 'event',
            room: this.roomCode,
            peerId: this.peerId,
            name: this.state.name,
            eventType,
            payload,
        });

        if (data.event && typeof data.event.id !== 'undefined') {
            this.processedEventIds.add(data.event.id);
            if (data.event.id > this.lastEventId) {
                this.lastEventId = data.event.id;
            }
        }

        return data;
    }

    sendChat(text) {
        return this.sendEvent('chat', { text });
    }

    sendReaction(emoji, label) {
        return this.sendEvent('reaction', { emoji, label });
    }

    sendCaption(text, isFinal = true) {
        return this.sendEvent('caption', { text, isFinal });
    }

    sendHandRaise(raised) {
        this.state.handRaised = Boolean(raised);
        return this.sendEvent('hand_raise', { raised: Boolean(raised) });
    }

    sendScreenShare(sharing) {
        this.state.screenSharing = Boolean(sharing);
        return this.sendEvent('screen_share', { sharing: Boolean(sharing) });
    }

    async leave(useBeacon = false) {
        this.stopPolling();
        if (!this.hasJoined) return;
        this.hasJoined = false;

        const payload = JSON.stringify({
            action: 'leave',
            room: this.roomCode,
            peerId: this.peerId,
            name: this.state.name,
        });

        if (useBeacon && navigator.sendBeacon) {
            const blob = new Blob([payload], { type: 'application/json' });
            navigator.sendBeacon(this.apiUrl, blob);
            return;
        }

        try {
            await fetch(this.apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: payload,
                keepalive: true,
            });
        } catch (_) {
            // ignore network errors on leave
        }
    }
}

window.MeetSignaling = MeetSignaling;
