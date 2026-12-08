/**
 * Module 12 - Settings Controller (MeetSettingsModal)
 * Works across Home Page, Meeting Lobby, and Active Meeting Room.
 */
class MeetSettingsModal {
    constructor(options = {}) {
        this._t = (key, vars) => (window.MeetI18n ? window.MeetI18n.t(key, vars) : key);
        this.modalEl = document.getElementById(options.modalId || 'settingsModal');
        this.onDeviceChange = typeof options.onDeviceChange === 'function' ? options.onDeviceChange : null;

        this.selectedAudioInput = localStorage.getItem('gm_audio_input') || '';
        this.selectedAudioOutput = localStorage.getItem('gm_audio_output') || '';
        this.selectedVideoInput = localStorage.getItem('gm_video_input') || '';

        this.activeTab = 'audio';
        this.isOpen = false;

        this.previewAudioStream = null;
        this.previewVideoStream = null;
        this.audioContext = null;
        this.analyser = null;
        this.meterRafId = null;
        this.isTestingSpeaker = false;

        if (!this.modalEl) {
            return;
        }

        this.micSelect = this.modalEl.querySelector('#settingsMicSelect');
        this.speakerSelect = this.modalEl.querySelector('#settingsSpeakerSelect');
        this.camSelect = this.modalEl.querySelector('#settingsCamSelect');
        this.micMeterFill = this.modalEl.querySelector('#settingsMicMeterFill');
        this.micMeterStatus = this.modalEl.querySelector('#settingsMicMeterStatus');
        this.testSpeakerBtn = this.modalEl.querySelector('#settingsTestSpeakerBtn');
        this.videoPreviewEl = this.modalEl.querySelector('#settingsVideoPreview');
        this.videoPlaceholderEl = this.modalEl.querySelector('#settingsVideoPlaceholder');
        this.closeBtn = this.modalEl.querySelector('#settingsCloseBtn');
        this.tabButtons = Array.from(this.modalEl.querySelectorAll('[data-settings-tab]'));
        this.panels = Array.from(this.modalEl.querySelectorAll('[data-settings-panel]'));

        this._bindEvents();
    }

    _bindEvents() {
        if (this.closeBtn) {
            this.closeBtn.addEventListener('click', () => this.close());
        }

        this.modalEl.addEventListener('click', (e) => {
            if (e.target === this.modalEl) {
                this.close();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isOpen) {
                this.close();
            }
        });

        this.tabButtons.forEach((btn) => {
            btn.addEventListener('click', () => {
                this.switchTab(btn.dataset.settingsTab);
            });
        });

        if (this.micSelect) {
            this.micSelect.addEventListener('change', async () => {
                this.selectedAudioInput = this.micSelect.value;
                localStorage.setItem('gm_audio_input', this.selectedAudioInput);
                await this._startMicPreview();
                if (this.onDeviceChange) {
                    this.onDeviceChange({ kind: 'audioinput', deviceId: this.selectedAudioInput });
                }
            });
        }

        if (this.speakerSelect) {
            this.speakerSelect.addEventListener('change', () => {
                this.selectedAudioOutput = this.speakerSelect.value;
                localStorage.setItem('gm_audio_output', this.selectedAudioOutput);
                if (this.onDeviceChange) {
                    this.onDeviceChange({ kind: 'audiooutput', deviceId: this.selectedAudioOutput });
                }
            });
        }

        if (this.camSelect) {
            this.camSelect.addEventListener('change', async () => {
                this.selectedVideoInput = this.camSelect.value;
                localStorage.setItem('gm_video_input', this.selectedVideoInput);
                await this._startVideoPreview();
                if (this.onDeviceChange) {
                    this.onDeviceChange({ kind: 'videoinput', deviceId: this.selectedVideoInput });
                }
            });
        }

        if (this.testSpeakerBtn) {
            this.testSpeakerBtn.addEventListener('click', () => {
                this.testSpeaker();
            });
        }

        if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
            navigator.mediaDevices.addEventListener('devicechange', () => {
                if (this.isOpen) {
                    this.populateDevices();
                }
            });
        }
    }

    getSelectedDevices() {
        return {
            audioInputId: this.selectedAudioInput,
            audioOutputId: this.selectedAudioOutput,
            videoInputId: this.selectedVideoInput,
        };
    }

    async open(initialTab = 'audio') {
        if (!this.modalEl) return;
        this.isOpen = true;
        this.modalEl.classList.remove('hidden');
        await this.populateDevices();
        await this.switchTab(initialTab);
    }

    close() {
        if (!this.modalEl) return;
        this.isOpen = false;
        this.modalEl.classList.add('hidden');
        this._stopAudioPreview();
        this._stopVideoPreview();
    }

    async switchTab(tabName) {
        this.activeTab = tabName;

        this.tabButtons.forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.settingsTab === tabName);
        });
        this.panels.forEach((panel) => {
            panel.classList.toggle('active', panel.dataset.settingsPanel === tabName);
        });

        this._stopAudioPreview();
        this._stopVideoPreview();

        if (tabName === 'audio') {
            await this._startMicPreview();
            await this.populateDevices();
        } else if (tabName === 'video') {
            await this._startVideoPreview();
            await this.populateDevices();
        }
    }

    async populateDevices() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
            this._fillFallbackSelect(this.micSelect, this._t('settings.micUnavailable'));
            this._fillFallbackSelect(this.speakerSelect, this._t('settings.defaultSpeaker'));
            this._fillFallbackSelect(this.camSelect, this._t('settings.camUnavailable'));
            return;
        }

        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            const mics = devices.filter((d) => d.kind === 'audioinput');
            const speakers = devices.filter((d) => d.kind === 'audiooutput');
            const cameras = devices.filter((d) => d.kind === 'videoinput');

            this._populateSelect(this.micSelect, mics, this._t('settings.microphone'), this.selectedAudioInput, (val) => {
                this.selectedAudioInput = val;
            });
            this._populateSelect(this.speakerSelect, speakers, this._t('settings.speakers'), this.selectedAudioOutput, (val) => {
                this.selectedAudioOutput = val;
            }, this._t('settings.defaultSpeaker'));
            this._populateSelect(this.camSelect, cameras, this._t('settings.camera'), this.selectedVideoInput, (val) => {
                this.selectedVideoInput = val;
            });
        } catch (err) {
            console.warn('Could not enumerate media devices:', err);
        }
    }

    _fillFallbackSelect(selectEl, label) {
        if (!selectEl) return;
        selectEl.innerHTML = '';
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = label;
        selectEl.appendChild(opt);
    }

    _populateSelect(selectEl, list, fallbackPrefix, selectedId, onAutoPick, emptyLabel = null) {
        if (!selectEl) return;
        selectEl.innerHTML = '';

        if (!list.length) {
            const opt = document.createElement('option');
            opt.value = '';
            opt.textContent = emptyLabel || this._t('settings.noDeviceFound', { kind: fallbackPrefix.toLowerCase() });
            selectEl.appendChild(opt);
            return;
        }

        let foundSelected = false;
        list.forEach((device, idx) => {
            const opt = document.createElement('option');
            opt.value = device.deviceId;
            opt.textContent = device.label || `${fallbackPrefix} ${idx + 1}`;
            if (device.deviceId === selectedId) {
                opt.selected = true;
                foundSelected = true;
            }
            selectEl.appendChild(opt);
        });

        if (!foundSelected && list[0]) {
            selectEl.value = list[0].deviceId;
            if (onAutoPick && !selectedId) {
                onAutoPick(list[0].deviceId);
            }
        }
    }

    async _startMicPreview() {
        this._stopAudioPreview();

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            if (this.micMeterStatus) this.micMeterStatus.textContent = this._t('settings.unavailable');
            return;
        }

        if (this.micMeterStatus) this.micMeterStatus.textContent = this._t('settings.checkingMic');

        try {
            const constraints = {
                audio: this.selectedAudioInput ? { deviceId: { ideal: this.selectedAudioInput } } : true,
                video: false,
            };
            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            if (!this.isOpen || this.activeTab !== 'audio') {
                stream.getTracks().forEach((t) => t.stop());
                return;
            }

            this.previewAudioStream = stream;
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) {
                if (this.micMeterStatus) this.micMeterStatus.textContent = this._t('settings.micActive');
                return;
            }

            this.audioContext = new AudioCtx();
            const source = this.audioContext.createMediaStreamSource(stream);
            this.analyser = this.audioContext.createAnalyser();
            this.analyser.fftSize = 256;
            source.connect(this.analyser);

            const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
            if (this.micMeterStatus) this.micMeterStatus.textContent = this._t('settings.micActive');

            const updateMeter = () => {
                if (!this.analyser || !this.isOpen || this.activeTab !== 'audio') {
                    return;
                }
                this.analyser.getByteFrequencyData(dataArray);
                let sum = 0;
                for (let i = 0; i < dataArray.length; i++) {
                    sum += dataArray[i];
                }
                const avg = sum / dataArray.length;
                const level = Math.min(100, Math.round((avg / 90) * 100));
                if (this.micMeterFill) {
                    this.micMeterFill.style.width = `${level}%`;
                }
                if (this.micMeterStatus) {
                    this.micMeterStatus.textContent = level > 12 ? this._t('settings.micSpeaking') : this._t('settings.micActive');
                }
                this.meterRafId = requestAnimationFrame(updateMeter);
            };

            updateMeter();
        } catch (err) {
            if (this.micMeterFill) this.micMeterFill.style.width = '0%';
            if (this.micMeterStatus) this.micMeterStatus.textContent = this._t('settings.micBlocked');
        }
    }

    _stopAudioPreview() {
        if (this.meterRafId) {
            cancelAnimationFrame(this.meterRafId);
            this.meterRafId = null;
        }
        if (this.previewAudioStream) {
            this.previewAudioStream.getTracks().forEach((t) => t.stop());
            this.previewAudioStream = null;
        }
        if (this.audioContext) {
            try {
                this.audioContext.close();
            } catch (_) {
                // ignore
            }
            this.audioContext = null;
            this.analyser = null;
        }
        if (this.micMeterFill) {
            this.micMeterFill.style.width = '0%';
        }
    }

    async _startVideoPreview() {
        this._stopVideoPreview();

        if (!this.videoPreviewEl) return;

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            if (this.videoPlaceholderEl) {
                this.videoPlaceholderEl.classList.remove('hidden');
                this.videoPlaceholderEl.textContent = this._t('settings.camUnavailableBrowser');
            }
            return;
        }

        if (this.videoPlaceholderEl) {
            this.videoPlaceholderEl.classList.remove('hidden');
            this.videoPlaceholderEl.textContent = this._t('settings.startingCam');
        }

        try {
            const constraints = {
                video: this.selectedVideoInput
                    ? { deviceId: { ideal: this.selectedVideoInput }, width: { ideal: 640 }, height: { ideal: 360 } }
                    : { width: { ideal: 640 }, height: { ideal: 360 } },
                audio: false,
            };
            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            if (!this.isOpen || this.activeTab !== 'video') {
                stream.getTracks().forEach((t) => t.stop());
                return;
            }

            this.previewVideoStream = stream;
            this.videoPreviewEl.srcObject = stream;
            await this.videoPreviewEl.play().catch(() => {});
            if (this.videoPlaceholderEl) {
                this.videoPlaceholderEl.classList.add('hidden');
            }
        } catch (err) {
            if (this.videoPlaceholderEl) {
                this.videoPlaceholderEl.classList.remove('hidden');
                this.videoPlaceholderEl.textContent = this._t('settings.camDenied');
            }
        }
    }

    _stopVideoPreview() {
        if (this.previewVideoStream) {
            this.previewVideoStream.getTracks().forEach((t) => t.stop());
            this.previewVideoStream = null;
        }
        if (this.videoPreviewEl) {
            this.videoPreviewEl.srcObject = null;
        }
    }

    async testSpeaker() {
        if (this.isTestingSpeaker) return;
        this.isTestingSpeaker = true;

        const originalText = this.testSpeakerBtn ? this.testSpeakerBtn.textContent : 'Test';
        if (this.testSpeakerBtn) {
            this.testSpeakerBtn.textContent = this._t('settings.playing');
            this.testSpeakerBtn.disabled = true;
        }

        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;

            const ctx = new AudioCtx();
            const dest = ctx.createMediaStreamDestination();
            const now = ctx.currentTime;
            const notes = [523.25, 659.25, 783.99];

            notes.forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.18);
                gain.gain.setValueAtTime(0.001, now + idx * 0.18);
                gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.18 + 0.03);
                gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.18 + 0.28);

                osc.connect(gain);
                gain.connect(dest);
                osc.start(now + idx * 0.18);
                osc.stop(now + idx * 0.18 + 0.3);
            });

            const audioEl = new Audio();
            audioEl.srcObject = dest.stream;
            if (typeof audioEl.setSinkId === 'function' && this.selectedAudioOutput) {
                await audioEl.setSinkId(this.selectedAudioOutput).catch(() => {});
            }
            await audioEl.play().catch(() => {});

            await new Promise((resolve) => setTimeout(resolve, 950));
            audioEl.pause();
            audioEl.srcObject = null;
            await ctx.close().catch(() => {});
        } catch (err) {
            console.warn('Speaker test failed:', err);
        } finally {
            this.isTestingSpeaker = false;
            if (this.testSpeakerBtn) {
                this.testSpeakerBtn.textContent = this._t('settings.test');
                this.testSpeakerBtn.disabled = false;
            }
        }
    }
}

window.MeetSettingsModal = MeetSettingsModal;
