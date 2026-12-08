/**
 * Google Meet - Main Application Controller (assets/js/app.js)
 * Drives Home Page (index.php) and Meeting Lobby / Room / Exit (room.php).
 */
(function () {
    'use strict';

    const STORAGE_NAME_KEY = 'gm_display_name';
    const STORAGE_AVATAR_KEY = 'gm_profile_avatar';
    const STORAGE_ACCOUNTS_KEY = 'gm_accounts';
    const STORAGE_LAST_ACCOUNT_KEY = 'gm_last_account_id';
    const SESSION_ACCOUNT_KEY = 'gm_tab_account_id';
    const DEFAULT_NAME = 'Google User';
    const AVATAR_COLORS = [
        '#1a73e8', '#d93025', '#188038', '#e37400',
        '#8430ce', '#007b83', '#c5221f', '#1967d2',
    ];

    function t(key, vars) {
        return window.MeetI18n ? window.MeetI18n.t(key, vars) : key;
    }

    function getUiLocale() {
        return window.MeetI18n ? window.MeetI18n.getLocale() : undefined;
    }

    // =========================================================================
    // Shared Utilities & Independent Account Store
    // =========================================================================

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function isValidAvatarDataUrl(url) {
        return typeof url === 'string' && /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(url);
    }

    function generateAccountId() {
        return `acc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    }

    function normalizePrefs(raw) {
        const p = raw && typeof raw === 'object' ? raw : {};
        return {
            micOn: typeof p.micOn === 'boolean' ? p.micOn : true,
            camOn: typeof p.camOn === 'boolean' ? p.camOn : true,
            captionsOn: typeof p.captionsOn === 'boolean' ? p.captionsOn : false,
        };
    }

    function loadAccounts() {
        let accounts = [];
        try {
            const raw = localStorage.getItem(STORAGE_ACCOUNTS_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    accounts = parsed
                        .filter((a) => a && typeof a.id === 'string')
                        .map((a) => ({
                            id: a.id,
                            name: (String(a.name || '').trim().slice(0, 50)) || DEFAULT_NAME,
                            avatar: isValidAvatarDataUrl(a.avatar) ? a.avatar : '',
                            prefs: normalizePrefs(a.prefs),
                        }));
                }
            }
        } catch (_) {
            accounts = [];
        }

        if (accounts.length === 0) {
            // Migrate legacy single-user keys if present
            const legacyName = (localStorage.getItem(STORAGE_NAME_KEY) || '').trim().slice(0, 50) || DEFAULT_NAME;
            const legacyAvatarRaw = (localStorage.getItem(STORAGE_AVATAR_KEY) || '').trim();
            const legacyAvatar = isValidAvatarDataUrl(legacyAvatarRaw) ? legacyAvatarRaw : '';
            accounts = [{ id: 'acc_default', name: legacyName, avatar: legacyAvatar, prefs: normalizePrefs() }];
            saveAccounts(accounts);
        }

        return accounts;
    }

    function saveAccounts(accounts) {
        try {
            localStorage.setItem(STORAGE_ACCOUNTS_KEY, JSON.stringify(accounts));
            return true;
        } catch (_) {
            showToast(t('toast.storageFull'));
            return false;
        }
    }

    function getActiveAccount() {
        const accounts = loadAccounts();
        let activeId = '';
        try {
            activeId = sessionStorage.getItem(SESSION_ACCOUNT_KEY) || '';
        } catch (_) {
            // ignore
        }

        let found = accounts.find((a) => a.id === activeId);
        if (!found) {
            const lastId = localStorage.getItem(STORAGE_LAST_ACCOUNT_KEY) || '';
            found = accounts.find((a) => a.id === lastId) || accounts[0];
            try {
                sessionStorage.setItem(SESSION_ACCOUNT_KEY, found.id);
            } catch (_) {
                // ignore
            }
        }
        return found;
    }

    function switchActiveAccount(accountId) {
        const accounts = loadAccounts();
        const target = accounts.find((a) => a.id === accountId);
        if (!target) return getActiveAccount();

        try {
            sessionStorage.setItem(SESSION_ACCOUNT_KEY, target.id);
        } catch (_) {
            // ignore
        }
        localStorage.setItem(STORAGE_LAST_ACCOUNT_KEY, target.id);
        return target;
    }

    function createIndependentAccount(initialName = '') {
        const accounts = loadAccounts();
        const nextNum = accounts.length + 1;
        const name = (initialName || '').trim().slice(0, 50) || `User ${nextNum}`;
        const newAcc = { id: generateAccountId(), name, avatar: '', prefs: normalizePrefs() };
        accounts.push(newAcc);
        saveAccounts(accounts);
        return switchActiveAccount(newAcc.id);
    }

    function updateActiveAccount(patch) {
        const active = getActiveAccount();
        const accounts = loadAccounts();
        const idx = accounts.findIndex((a) => a.id === active.id);
        if (idx === -1) return active;

        if (Object.prototype.hasOwnProperty.call(patch, 'name')) {
            accounts[idx].name = (String(patch.name || '').trim().slice(0, 50)) || DEFAULT_NAME;
        }
        if (Object.prototype.hasOwnProperty.call(patch, 'avatar')) {
            accounts[idx].avatar = isValidAvatarDataUrl(patch.avatar) ? patch.avatar : '';
        }
        if (patch.prefs && typeof patch.prefs === 'object') {
            accounts[idx].prefs = normalizePrefs({ ...accounts[idx].prefs, ...patch.prefs });
        }

        saveAccounts(accounts);
        // Keep legacy keys mirrored for backwards compatibility with single-user tests
        localStorage.setItem(STORAGE_NAME_KEY, accounts[idx].name);
        if (accounts[idx].avatar) {
            localStorage.setItem(STORAGE_AVATAR_KEY, accounts[idx].avatar);
        } else {
            localStorage.removeItem(STORAGE_AVATAR_KEY);
        }
        return accounts[idx];
    }

    function getAccountPrefs() {
        return normalizePrefs(getActiveAccount().prefs);
    }

    function saveAccountPrefs(prefsPatch) {
        return updateActiveAccount({ prefs: prefsPatch }).prefs;
    }

    function deleteAccountById(accountId) {
        const accounts = loadAccounts();
        if (accounts.length <= 1) {
            showToast(t('toast.oneAccountRequired'));
            return getActiveAccount();
        }
        const remaining = accounts.filter((a) => a.id !== accountId);
        saveAccounts(remaining);

        const active = getActiveAccount();
        if (!remaining.some((a) => a.id === active.id)) {
            return switchActiveAccount(remaining[0].id);
        }
        return active;
    }

    function getStoredName() {
        return getActiveAccount().name;
    }

    function saveStoredName(name) {
        return updateActiveAccount({ name }).name;
    }

    function getStoredAvatar() {
        return getActiveAccount().avatar;
    }

    function saveStoredAvatar(dataUrl) {
        return updateActiveAccount({ avatar: dataUrl }).avatar;
    }

    function clearStoredAvatar() {
        return updateActiveAccount({ avatar: '' }).avatar;
    }

    function renderAccountSwitcherList(listEl, countEl, onSelect, onDelete) {
        if (!listEl) return;
        const accounts = loadAccounts();
        const active = getActiveAccount();

        if (countEl) {
            countEl.textContent = String(accounts.length);
        }

        listEl.innerHTML = '';
        accounts.forEach((acc) => {
            const isCurrent = acc.id === active.id;
            const row = document.createElement('div');
            row.className = `account-item${isCurrent ? ' active' : ''}`;
            row.dataset.accountId = acc.id;

            const main = document.createElement('div');
            main.className = 'account-item-main';

            const av = document.createElement('span');
            av.className = 'avatar-circle avatar-sm';
            renderAvatarElement(av, acc.name, acc.avatar);

            const nameSpan = document.createElement('span');
            nameSpan.className = 'account-item-name';
            nameSpan.textContent = acc.name;

            main.appendChild(av);
            main.appendChild(nameSpan);
            row.appendChild(main);

            if (isCurrent) {
                const badge = document.createElement('span');
                badge.className = 'account-item-badge';
                badge.textContent = t('nav.activeBadge');
                row.appendChild(badge);
            } else if (accounts.length > 1) {
                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'account-delete-btn';
                delBtn.title = t('nav.removeAccount', { name: acc.name });
                delBtn.setAttribute('aria-label', t('nav.removeAccount', { name: acc.name }));
                delBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>';
                delBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    onDelete(acc.id);
                });
                row.appendChild(delBtn);
            }

            row.addEventListener('click', () => {
                if (!isCurrent) {
                    onSelect(acc.id);
                }
            });

            listEl.appendChild(row);
        });
    }

    function resizeAvatarFile(file, size = 160) {
        return new Promise((resolve, reject) => {
            if (!file || !file.type || !file.type.startsWith('image/')) {
                reject(new Error('Please select a valid image file.'));
                return;
            }
            const reader = new FileReader();
            reader.onerror = () => reject(new Error('Failed to read image file.'));
            reader.onload = () => {
                const img = new Image();
                img.onerror = () => reject(new Error('Unsupported image format.'));
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    canvas.width = size;
                    canvas.height = size;
                    const ctx = canvas.getContext('2d');
                    if (!ctx) {
                        reject(new Error('Canvas unavailable.'));
                        return;
                    }
                    // Center-crop square
                    const side = Math.min(img.width, img.height);
                    const sx = (img.width - side) / 2;
                    const sy = (img.height - side) / 2;
                    ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
                    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
                    resolve(dataUrl);
                };
                img.src = reader.result;
            };
            reader.readAsDataURL(file);
        });
    }

    function renderAvatarElement(el, name, avatarUrl) {
        if (!el) return;
        const cleanAvatar = isValidAvatarDataUrl(avatarUrl) ? avatarUrl : '';
        if (cleanAvatar) {
            el.style.backgroundColor = 'transparent';
            let img = el.querySelector('img');
            if (!img) {
                el.textContent = '';
                img = document.createElement('img');
                el.appendChild(img);
            }
            if (img.src !== cleanAvatar) {
                img.src = cleanAvatar;
            }
            img.alt = name || DEFAULT_NAME;
        } else {
            el.style.backgroundColor = getAvatarColor(name);
            el.textContent = getInitial(name);
        }
    }

    function getInitial(name) {
        const clean = (name || DEFAULT_NAME).trim();
        return clean ? clean.charAt(0).toUpperCase() : 'G';
    }

    function getAvatarColor(seed) {
        let hash = 0;
        const text = String(seed || 'Google User');
        for (let i = 0; i < text.length; i++) {
            hash = ((hash << 5) - hash) + text.charCodeAt(i);
            hash |= 0;
        }
        return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
    }

    function formatClockDate(date) {
        const locale = getUiLocale();
        const timeStr = date.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
        const dateStr = date.toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' });
        return `${timeStr} • ${dateStr}`;
    }

    function formatShortTime(date) {
        return date.toLocaleTimeString(getUiLocale(), { hour: 'numeric', minute: '2-digit' });
    }

    function formatDuration(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    function generatePeerId() {
        if (window.crypto && crypto.getRandomValues) {
            const bytes = new Uint8Array(6);
            crypto.getRandomValues(bytes);
            const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
            return `peer_${Date.now().toString(36)}_${hex}`;
        }
        return `peer_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    }

    async function copyToClipboard(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            try {
                await navigator.clipboard.writeText(text);
                return true;
            } catch (_) {
                // fallback below
            }
        }
        try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand('copy');
            document.body.removeChild(ta);
            return ok;
        } catch (_) {
            return false;
        }
    }

    function showToast(message, durationMs = 3000) {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = message;
        container.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 200ms ease';
            setTimeout(() => toast.remove(), 220);
        }, durationMs);
    }

    function playNotificationChime() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            const ctx = new AudioCtx();
            const now = ctx.currentTime;

            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(880, now);
            osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.12);

            gain.gain.setValueAtTime(0.001, now);
            gain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.24);

            setTimeout(() => ctx.close().catch(() => {}), 350);
        } catch (_) {
            // ignore autoplay blocks
        }
    }

    function formatMeetingCodeInput(value) {
        const trimmed = value.trim();
        // Do not alter full URLs or paths
        if (trimmed.includes('://') || trimmed.includes('?') || trimmed.includes('/') || trimmed.includes('.')) {
            return value;
        }
        const clean = trimmed.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10);
        if (clean.length <= 3) return clean;
        if (clean.length <= 7) return `${clean.slice(0, 3)}-${clean.slice(3)}`;
        return `${clean.slice(0, 3)}-${clean.slice(3, 7)}-${clean.slice(7, 10)}`;
    }

    // SVG Icon helpers for dynamic DOM elements
    const ICONS = {
        micOn: '<svg viewBox="0 0 24 24"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.49 6-3.31 6-6.72h-1.7z"/></svg>',
        micOff: '<svg viewBox="0 0 24 24"><path d="M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z"/></svg>',
        camOn: '<svg viewBox="0 0 24 24"><path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/></svg>',
        camOff: '<svg viewBox="0 0 24 24"><path d="M21 6.5l-4 4V7c0-.55-.45-1-1-1H9.82L21 17.18V6.5zM3.27 2L2 3.27 4.73 6H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.21 0 .39-.08.54-.18L19.73 21 21 19.73 3.27 2z"/></svg>',
        pin: '<svg viewBox="0 0 24 24"><path d="M16 9V4h1c.55 0 1-.45 1-1s-.45-1-1-1H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3z"/></svg>',
        pip: '<svg viewBox="0 0 24 24"><path d="M19 7h-8v6h8V7zm2-4H3c-1.1 0-2 .9-2 2v14c0 1.1.9 1.98 2 1.98h18c1.1 0 2-.88 2-1.98V5c0-1.1-.9-2-2-2zm0 16.01H3V4.98h18v14.03z"/></svg>',
        fullscreen: '<svg viewBox="0 0 24 24"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>',
    };

    // =========================================================================
    // MODULE 01: HOME PAGE (index.php)
    // =========================================================================

    function initHomePage() {
        const settingsModal = new MeetSettingsModal({ modalId: 'settingsModal' });

        // Live date & time in navbar
        const dateTimeEl = document.getElementById('navDateTime');
        const updateClock = () => {
            if (dateTimeEl) {
                dateTimeEl.textContent = formatClockDate(new Date());
            }
        };
        updateClock();
        setInterval(updateClock, 15000);

        // Profile state & dropdown
        const profileBtn = document.getElementById('profileBtn');
        const profileDropdown = document.getElementById('profileDropdown');
        const navAvatar = document.getElementById('navAvatar');
        const dropdownAvatar = document.getElementById('dropdownAvatar');
        const dropdownName = document.getElementById('dropdownName');
        const profileNameInput = document.getElementById('profileNameInput');
        const saveNameBtn = document.getElementById('saveNameBtn');
        const profileAvatarInput = document.getElementById('profileAvatarInput');
        const changePhotoBtn = document.getElementById('changePhotoBtn');
        const removePhotoBtn = document.getElementById('removePhotoBtn');
        const accountList = document.getElementById('accountList');
        const accountCountLabel = document.getElementById('accountCountLabel');
        const addAccountBtn = document.getElementById('addAccountBtn');

        const renderProfile = () => {
            const active = getActiveAccount();
            renderAvatarElement(navAvatar, active.name, active.avatar);
            renderAvatarElement(dropdownAvatar, active.name, active.avatar);
            if (dropdownName) dropdownName.textContent = active.name;
            if (profileNameInput) profileNameInput.value = active.name;
            if (removePhotoBtn) removePhotoBtn.classList.toggle('hidden', !active.avatar);

            renderAccountSwitcherList(
                accountList,
                accountCountLabel,
                (accountId) => {
                    const switched = switchActiveAccount(accountId);
                    renderProfile();
                    showToast(t('toast.switchedAccount', { name: switched.name }));
                },
                (accountId) => {
                    deleteAccountById(accountId);
                    renderProfile();
                    showToast(t('toast.accountRemoved'));
                }
            );
        };
        renderProfile();

        addAccountBtn?.addEventListener('click', () => {
            const created = createIndependentAccount();
            renderProfile();
            profileNameInput?.focus();
            profileNameInput?.select();
            showToast(t('toast.accountCreated', { name: created.name }));
        });

        const triggerPhotoPicker = () => profileAvatarInput?.click();
        changePhotoBtn?.addEventListener('click', triggerPhotoPicker);
        dropdownAvatar?.addEventListener('click', triggerPhotoPicker);

        profileAvatarInput?.addEventListener('change', async () => {
            const file = profileAvatarInput.files?.[0];
            profileAvatarInput.value = '';
            if (!file) return;
            try {
                const resized = await resizeAvatarFile(file, 160);
                saveStoredAvatar(resized);
                renderProfile();
                showToast(t('toast.photoUpdated'));
            } catch (err) {
                showToast(err.message || t('toast.photoFailed'));
            }
        });

        removePhotoBtn?.addEventListener('click', () => {
            clearStoredAvatar();
            renderProfile();
            showToast(t('toast.photoRemoved'));
        });

        // Dropdown toggles
        const helpBtn = document.getElementById('helpBtn');
        const helpDropdown = document.getElementById('helpDropdown');
        const newMeetingBtn = document.getElementById('newMeetingBtn');
        const newMeetingDropdown = document.getElementById('newMeetingDropdown');
        const settingsBtn = document.getElementById('settingsBtn');

        const closeAllDropdowns = () => {
            profileDropdown?.classList.add('hidden');
            profileBtn?.classList.remove('active');
            helpDropdown?.classList.add('hidden');
            helpBtn?.classList.remove('active');
            newMeetingDropdown?.classList.add('hidden');
            document.querySelectorAll('.lang-dropdown').forEach((m) => m.classList.add('hidden'));
            document.querySelectorAll('[data-lang-toggle]').forEach((b) => {
                b.classList.remove('active');
                b.setAttribute('aria-expanded', 'false');
            });
        };

        profileBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            const wasHidden = profileDropdown.classList.contains('hidden');
            closeAllDropdowns();
            if (wasHidden) {
                renderProfile();
                profileDropdown.classList.remove('hidden');
                profileBtn.classList.add('active');
                profileNameInput?.focus();
            }
        });

        profileDropdown?.addEventListener('click', (e) => e.stopPropagation());

        const handleSaveName = () => {
            const saved = saveStoredName(profileNameInput?.value || '');
            renderProfile();
            showToast(t('toast.nameSaved', { name: saved }));
            closeAllDropdowns();
        };

        saveNameBtn?.addEventListener('click', handleSaveName);
        profileNameInput?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                handleSaveName();
            }
        });

        helpBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            const wasHidden = helpDropdown.classList.contains('hidden');
            closeAllDropdowns();
            if (wasHidden) {
                helpDropdown.classList.remove('hidden');
                helpBtn.classList.add('active');
            }
        });

        newMeetingBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            const wasHidden = newMeetingDropdown.classList.contains('hidden');
            closeAllDropdowns();
            if (wasHidden) {
                newMeetingDropdown.classList.remove('hidden');
            }
        });

        document.addEventListener('click', () => closeAllDropdowns());

        // Settings button
        settingsBtn?.addEventListener('click', () => {
            closeAllDropdowns();
            settingsModal.open('audio');
        });

        // Help menu actions
        const helpShortcutsBtn = document.getElementById('helpShortcutsBtn');
        const helpFeedbackBtn = document.getElementById('helpFeedbackBtn');
        const feedbackModal = document.getElementById('feedbackModal');
        const feedbackCloseBtn = document.getElementById('feedbackCloseBtn');
        const feedbackCancelBtn = document.getElementById('feedbackCancelBtn');
        const feedbackForm = document.getElementById('feedbackForm');
        const feedbackText = document.getElementById('feedbackText');

        helpShortcutsBtn?.addEventListener('click', () => {
            closeAllDropdowns();
            settingsModal.open('general');
        });

        helpFeedbackBtn?.addEventListener('click', () => {
            closeAllDropdowns();
            feedbackModal?.classList.remove('hidden');
            feedbackText?.focus();
        });

        const closeFeedbackModal = () => {
            feedbackModal?.classList.add('hidden');
            if (feedbackText) feedbackText.value = '';
        };

        feedbackCloseBtn?.addEventListener('click', closeFeedbackModal);
        feedbackCancelBtn?.addEventListener('click', closeFeedbackModal);
        feedbackModal?.addEventListener('click', (e) => {
            if (e.target === feedbackModal) closeFeedbackModal();
        });

        feedbackForm?.addEventListener('submit', (e) => {
            e.preventDefault();
            const text = (feedbackText?.value || '').trim();
            if (!text) {
                showToast(t('toast.enterFeedback'));
                return;
            }
            closeFeedbackModal();
            showToast(t('toast.feedbackSubmitted'));
        });

        // New Meeting Actions
        const createLaterBtn = document.getElementById('createLaterBtn');
        const startInstantBtn = document.getElementById('startInstantBtn');
        const linkModal = document.getElementById('meetingLinkModal');
        const linkModalCloseBtn = document.getElementById('linkModalCloseBtn');
        const linkModalDoneBtn = document.getElementById('linkModalDoneBtn');
        const generatedLinkText = document.getElementById('generatedLinkText');
        const copyGeneratedLinkBtn = document.getElementById('copyGeneratedLinkBtn');
        const openGeneratedLinkBtn = document.getElementById('openGeneratedLinkBtn');

        let latestCreatedRoom = null;

        async function createMeetingRoom() {
            const res = await fetch('api/room.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'create' }),
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
                throw new Error(data.error || 'Could not create meeting room.');
            }
            return data;
        }

        createLaterBtn?.addEventListener('click', async () => {
            closeAllDropdowns();
            try {
                const room = await createMeetingRoom();
                latestCreatedRoom = room;
                if (generatedLinkText) generatedLinkText.textContent = room.url;
                if (openGeneratedLinkBtn) openGeneratedLinkBtn.href = room.relativeUrl;
                linkModal?.classList.remove('hidden');
            } catch (err) {
                showToast(err.message || t('toast.createFailed'));
            }
        });

        startInstantBtn?.addEventListener('click', async () => {
            closeAllDropdowns();
            try {
                const room = await createMeetingRoom();
                window.location.href = room.relativeUrl;
            } catch (err) {
                showToast(err.message || t('toast.instantFailed'));
            }
        });

        const closeLinkModal = () => linkModal?.classList.add('hidden');
        linkModalCloseBtn?.addEventListener('click', closeLinkModal);
        linkModalDoneBtn?.addEventListener('click', closeLinkModal);
        linkModal?.addEventListener('click', (e) => {
            if (e.target === linkModal) closeLinkModal();
        });

        copyGeneratedLinkBtn?.addEventListener('click', async () => {
            if (!latestCreatedRoom) return;
            const ok = await copyToClipboard(latestCreatedRoom.url);
            showToast(ok ? t('toast.linkCopied') : t('toast.copyFailed'));
        });

        // Join Meeting Form
        const joinForm = document.getElementById('joinMeetingForm');
        const codeInput = document.getElementById('meetingCodeInput');
        const joinBtn = document.getElementById('joinMeetingBtn');
        const joinError = document.getElementById('joinError');

        const syncJoinButton = () => {
            const val = (codeInput?.value || '').trim();
            if (joinBtn) joinBtn.disabled = val.length === 0;
            if (joinError && val.length === 0) joinError.textContent = '';
        };

        codeInput?.addEventListener('input', () => {
            const formatted = formatMeetingCodeInput(codeInput.value);
            if (formatted !== codeInput.value) {
                codeInput.value = formatted;
            }
            if (joinError) joinError.textContent = '';
            syncJoinButton();
        });
        syncJoinButton();

        joinForm?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const raw = (codeInput?.value || '').trim();
            if (!raw) return;

            if (joinBtn) joinBtn.disabled = true;
            if (joinError) joinError.textContent = '';

            try {
                const res = await fetch('api/room.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'validate', code: raw }),
                });
                const data = await res.json();
                if (!res.ok || !data.valid) {
                    if (joinError) {
                        joinError.textContent = data.error || t('home.invalidCode');
                    }
                    return;
                }
                window.location.href = data.relativeUrl;
            } catch (err) {
                if (joinError) joinError.textContent = t('home.validateError');
            } finally {
                syncJoinButton();
            }
        });

        // Promotional Carousel
        const carouselSection = document.getElementById('homeCarousel');
        const carouselTrack = document.getElementById('carouselTrack');
        const prevBtn = document.getElementById('carouselPrevBtn');
        const nextBtn = document.getElementById('carouselNextBtn');
        const dots = Array.from(document.querySelectorAll('.carousel-dot'));
        const slideCount = dots.length || 3;

        let currentSlide = 0;
        let autoTimer = null;

        const goToSlide = (idx) => {
            currentSlide = (idx + slideCount) % slideCount;
            if (carouselTrack) {
                carouselTrack.style.transform = `translateX(-${currentSlide * 100}%)`;
            }
            dots.forEach((dot, i) => {
                dot.classList.toggle('active', i === currentSlide);
                dot.setAttribute('aria-current', i === currentSlide ? 'true' : 'false');
            });
        };

        const startCarouselAuto = () => {
            stopCarouselAuto();
            autoTimer = setInterval(() => goToSlide(currentSlide + 1), 5000);
        };

        const stopCarouselAuto = () => {
            if (autoTimer) {
                clearInterval(autoTimer);
                autoTimer = null;
            }
        };

        prevBtn?.addEventListener('click', () => {
            goToSlide(currentSlide - 1);
            startCarouselAuto();
        });
        nextBtn?.addEventListener('click', () => {
            goToSlide(currentSlide + 1);
            startCarouselAuto();
        });
        dots.forEach((dot, idx) => {
            dot.addEventListener('click', () => {
                goToSlide(idx);
                startCarouselAuto();
            });
        });

        carouselSection?.addEventListener('mouseenter', stopCarouselAuto);
        carouselSection?.addEventListener('mouseleave', startCarouselAuto);

        // Touch swipe support for phones and tablets
        let swipeStartX = 0;
        let swipeStartY = 0;
        carouselSection?.addEventListener('touchstart', (e) => {
            if (!e.touches || e.touches.length !== 1) return;
            swipeStartX = e.touches[0].clientX;
            swipeStartY = e.touches[0].clientY;
            stopCarouselAuto();
        }, { passive: true });

        carouselSection?.addEventListener('touchend', (e) => {
            if (!e.changedTouches || e.changedTouches.length !== 1) {
                startCarouselAuto();
                return;
            }
            const dx = e.changedTouches[0].clientX - swipeStartX;
            const dy = e.changedTouches[0].clientY - swipeStartY;
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                goToSlide(dx < 0 ? currentSlide + 1 : currentSlide - 1);
            }
            startCarouselAuto();
        }, { passive: true });

        goToSlide(0);
        startCarouselAuto();

        window.addEventListener('gm:langchange', (e) => {
            updateClock();
            renderProfile();
            if (!e.detail?.silent && e.detail?.meta?.label) {
                showToast(t('toast.langChanged', { lang: e.detail.meta.label }));
            }
        });
    }

    // =========================================================================
    // MODULES 02 - 07: MEETING LOBBY, CONFERENCE ROOM & EXIT SCREEN (room.php)
    // =========================================================================

    function initRoomPage() {
        const root = document.getElementById('roomPage');
        const roomCode = root.dataset.roomCode;
        const roomUrl = root.dataset.roomUrl || window.location.href;
        const localPeerId = generatePeerId();

        // Views
        const lobbyView = document.getElementById('lobbyView');
        const meetingView = document.getElementById('meetingView');
        const exitView = document.getElementById('exitView');

        // Lobby DOM
        const lobbyVideo = document.getElementById('lobbyPreviewVideo');
        const lobbyCamOff = document.getElementById('lobbyCamOff');
        const lobbyAvatar = document.getElementById('lobbyAvatar');
        const lobbyMicDot = document.getElementById('lobbyMicDot');
        const lobbyMicLabel = document.getElementById('lobbyMicLabel');
        const lobbyMicBtn = document.getElementById('lobbyMicBtn');
        const lobbyCamBtn = document.getElementById('lobbyCamBtn');
        const lobbyFlipCamBtn = document.getElementById('lobbyFlipCamBtn');
        const lobbySettingsBtn = document.getElementById('lobbySettingsBtn');
        const lobbyCopyCodeBtn = document.getElementById('lobbyCopyCodeBtn');
        const lobbyNameInput = document.getElementById('lobbyNameInput');
        const lobbyStatusNote = document.getElementById('lobbyStatusNote');
        const lobbyJoinBtn = document.getElementById('lobbyJoinBtn');
        const lobbyPresentBtn = document.getElementById('lobbyPresentBtn');
        const lobbyNavAvatar = document.getElementById('lobbyNavAvatar');
        const lobbyNavName = document.getElementById('lobbyNavName');
        const lobbyProfileBtn = document.getElementById('lobbyProfileBtn');
        const lobbyProfileDropdown = document.getElementById('lobbyProfileDropdown');
        const lobbyDropdownAvatar = document.getElementById('lobbyDropdownAvatar');
        const lobbyDropdownName = document.getElementById('lobbyDropdownName');
        const lobbyAvatarInput = document.getElementById('lobbyAvatarInput');
        const lobbyChangePhotoBtn = document.getElementById('lobbyChangePhotoBtn');
        const lobbyRemovePhotoBtn = document.getElementById('lobbyRemovePhotoBtn');
        const lobbyAccountList = document.getElementById('lobbyAccountList');
        const lobbyAccountCountLabel = document.getElementById('lobbyAccountCountLabel');
        const lobbyAddAccountBtn = document.getElementById('lobbyAddAccountBtn');

        // Active Meeting DOM
        const videoGrid = document.getElementById('videoGrid');
        const reactionsOverlay = document.getElementById('reactionsOverlay');
        const captionsBar = document.getElementById('captionsBar');
        const recBadge = document.getElementById('recBadge');
        const recTimerEl = document.getElementById('recTimer');
        const presentingBanner = document.getElementById('presentingBanner');
        const stopPresentingBannerBtn = document.getElementById('stopPresentingBannerBtn');
        const meetingClockEl = document.getElementById('meetingClock');
        const meetingDurationEl = document.getElementById('meetingDuration');
        const mobileMeetingDurationEl = document.getElementById('mobileMeetingDuration');
        const mobileTopRoomBtn = document.getElementById('mobileTopRoomBtn');
        const mobileFlipCamBtn = document.getElementById('mobileFlipCamBtn');
        const copyControlCodeBtn = document.getElementById('copyControlCodeBtn');
        const drawerBackdrop = document.getElementById('drawerBackdrop');

        // Control Bar Buttons
        const ctrlMicBtn = document.getElementById('ctrlMicBtn');
        const ctrlCamBtn = document.getElementById('ctrlCamBtn');
        const ctrlCaptionsBtn = document.getElementById('ctrlCaptionsBtn');
        const ctrlReactionsBtn = document.getElementById('ctrlReactionsBtn');
        const reactionPopup = document.getElementById('reactionPopup');
        const ctrlScreenBtn = document.getElementById('ctrlScreenBtn');
        const ctrlHandBtn = document.getElementById('ctrlHandBtn');
        const ctrlRecordBtn = document.getElementById('ctrlRecordBtn');
        const ctrlSettingsBtn = document.getElementById('ctrlSettingsBtn');
        const ctrlLeaveBtn = document.getElementById('ctrlLeaveBtn');
        const ctrlMoreBtn = document.getElementById('ctrlMoreBtn');
        const ctrlMoreDot = document.getElementById('ctrlMoreDot');
        const ctrlOverflowGroup = document.getElementById('ctrlOverflowGroup');
        const closeOverflowBtn = document.getElementById('closeOverflowBtn');

        // Drawers & Badges
        const toggleInfoDrawerBtn = document.getElementById('toggleInfoDrawerBtn');
        const togglePeopleDrawerBtn = document.getElementById('togglePeopleDrawerBtn');
        const toggleChatDrawerBtn = document.getElementById('toggleChatDrawerBtn');
        const peopleCountBadge = document.getElementById('peopleCountBadge');
        const peopleDrawerCount = document.getElementById('peopleDrawerCount');
        const chatUnreadBadge = document.getElementById('chatUnreadBadge');

        const drawerInfo = document.getElementById('drawerInfo');
        const drawerPeople = document.getElementById('drawerPeople');
        const drawerChat = document.getElementById('drawerChat');

        const copyJoinInfoBtn = document.getElementById('copyJoinInfoBtn');
        const addOthersCopyBtn = document.getElementById('addOthersCopyBtn');
        const peopleSearchInput = document.getElementById('peopleSearchInput');
        const peopleListEl = document.getElementById('peopleList');

        const chatMessagesEl = document.getElementById('chatMessages');
        const chatEmptyState = document.getElementById('chatEmptyState');
        const chatForm = document.getElementById('chatForm');
        const chatInput = document.getElementById('chatInput');
        const chatSendBtn = document.getElementById('chatSendBtn');
        const quickEmojiBtns = Array.from(document.querySelectorAll('.quick-emoji-btn'));

        // Exit Screen DOM
        const exitCountdownNum = document.getElementById('exitCountdownNum');
        const exitCountdownText = document.getElementById('exitCountdownText');
        const exitCountdownRing = document.getElementById('exitCountdownRing');
        const exitRejoinBtn = document.getElementById('exitRejoinBtn');
        const exitHomeBtn = document.getElementById('exitHomeBtn');
        const starButtons = Array.from(document.querySelectorAll('.star-btn'));
        const starActiveLabel = document.getElementById('starActiveLabel');
        const feedbackRatingWrap = document.getElementById('feedbackRatingWrap');
        const feedbackThanksWrap = document.getElementById('feedbackThanksWrap');

        // Meeting Runtime State (restores active account's last mic, camera & caption preferences)
        const initialPrefs = getAccountPrefs();
        let currentView = 'lobby'; // 'lobby' | 'meeting' | 'exit'
        let displayName = getStoredName();
        let profileAvatar = getStoredAvatar();
        let micOn = initialPrefs.micOn;
        let camOn = initialPrefs.camOn;
        let handRaised = false;
        let captionsOn = initialPrefs.captionsOn;
        let screenSharing = false;
        let isRecording = false;

        let activeDrawer = null; // 'info' | 'people' | 'chat' | null
        let pinnedPeerId = null;
        let unreadMessages = 0;

        /** @type {Map<string, object>} */
        const participantsMap = new Map();
        /** @type {Map<string, HTMLElement>} */
        const tileElements = new Map();
        /** @type {Map<string, MediaStream>} */
        const remoteStreams = new Map();
        let speakingPeers = new Set();

        // Recording state
        let mediaRecorder = null;
        let recordedChunks = [];
        let recTimerInterval = null;
        let recSeconds = 0;

        // SpeechRecognition state
        let speechRecognition = null;
        let speechRestartTimer = null;
        let speechStatusMessage = t('captions.enabled');
        let lastInterimSentAt = 0;
        const captionLines = [];
        let captionFadeTimer = null;
        let lastLobbyStatusKey = 'lobby.checkingMedia';

        // Exit countdown & meeting timers
        let exitTimer = null;
        let meetingClockTimer = null;
        let meetingDurationTimer = null;
        let meetingSeconds = 0;

        // Settings Modal
        const settingsModal = new MeetSettingsModal({
            modalId: 'settingsModal',
            onDeviceChange: async ({ kind, deviceId }) => {
                if (kind === 'audioinput') {
                    await webrtc.switchAudioDevice(deviceId);
                    showToast(t('toast.micUpdated'));
                } else if (kind === 'videoinput') {
                    await webrtc.switchVideoDevice(deviceId);
                    showToast(t('toast.camUpdated'));
                } else if (kind === 'audiooutput') {
                    applySpeakerToAllRemoteVideos(deviceId);
                    showToast(t('toast.speakerUpdated'));
                }
            },
        });

        const savedDevices = settingsModal.getSelectedDevices();

        // Signaling Client (joined when entering active meeting)
        const signaling = new MeetSignaling({
            roomCode,
            peerId: localPeerId,
            name: displayName,
            avatar: profileAvatar,
            micOn,
            camOn,
            screenSharing: false,
            handRaised: false,
            callbacks: {
                onParticipants: (list) => handleParticipantsUpdate(list),
                onSignal: (sig) => webrtc.handleSignal(sig),
                onEvent: (evt) => handleMeetingEvent(evt),
                onUserJoined: (p) => {
                    showToast(t('toast.userJoined', { name: p.name || 'Someone' }));
                },
                onUserLeft: (peerId) => {
                    const prev = participantsMap.get(peerId);
                    if (prev) {
                        showToast(t('toast.userLeft', { name: prev.name || 'Participant' }));
                    }
                    webrtc.disconnectPeer(peerId);
                },
                onError: () => {
                    // Transient polling errors are retried automatically
                },
            },
        });

        // WebRTC Manager
        const webrtc = new MeetWebRTC({
            localPeerId,
            audioDeviceId: savedDevices.audioInputId,
            videoDeviceId: savedDevices.videoInputId,
            sendSignal: (to, type, data) => signaling.sendSignal(to, type, data),
            onLocalStreamChange: (stream) => {
                if (currentView === 'lobby') {
                    if (lobbyVideo) {
                        lobbyVideo.srcObject = stream;
                        lobbyVideo.play().catch(() => {});
                    }
                } else if (currentView === 'meeting') {
                    attachStreamToTile(localPeerId, stream, true);
                }
            },
            onRemoteStream: (peerId, stream) => {
                remoteStreams.set(peerId, stream);
                attachStreamToTile(peerId, stream, false);
            },
            onPeerDisconnected: (peerId) => {
                remoteStreams.delete(peerId);
                if (pinnedPeerId === peerId) {
                    pinnedPeerId = null;
                }
                removeTile(peerId);
                layoutVideoGrid();
            },
            onActiveSpeakerChange: (speakingSet) => {
                speakingPeers = speakingSet;
                updateActiveSpeakerUI();
            },
            onScreenShareEnded: () => {
                screenSharing = false;
                updateScreenShareUI();
                signaling.sendScreenShare(false).catch(() => {});
                updateLocalParticipantRecord();
                showToast(t('toast.screenStopped'));
            },
        });

        // ---------------------------------------------------------------------
        // Lobby Initialization & Interactions
        // ---------------------------------------------------------------------

        function renderLobbyIdentity() {
            renderAvatarElement(lobbyAvatar, displayName, profileAvatar);
            renderAvatarElement(lobbyNavAvatar, displayName, profileAvatar);
            renderAvatarElement(lobbyDropdownAvatar, displayName, profileAvatar);
            if (lobbyNavName) {
                lobbyNavName.textContent = displayName;
            }
            if (lobbyDropdownName) {
                lobbyDropdownName.textContent = displayName;
            }
            if (lobbyNameInput && document.activeElement !== lobbyNameInput) {
                lobbyNameInput.value = displayName;
            }
            if (lobbyRemovePhotoBtn) {
                lobbyRemovePhotoBtn.classList.toggle('hidden', !profileAvatar);
            }

            renderAccountSwitcherList(
                lobbyAccountList,
                lobbyAccountCountLabel,
                async (accountId) => {
                    const switched = switchActiveAccount(accountId);
                    displayName = switched.name;
                    profileAvatar = switched.avatar;
                    const prefs = normalizePrefs(switched.prefs);
                    captionsOn = prefs.captionsOn;
                    micOn = await webrtc.toggleMic(prefs.micOn);
                    camOn = await webrtc.toggleCam(prefs.camOn);
                    if (lobbyNameInput) lobbyNameInput.value = displayName;
                    renderLobbyIdentity();
                    renderLobbyMediaState();
                    showToast(t('toast.switchedAccount', { name: displayName }));
                },
                async (accountId) => {
                    const active = deleteAccountById(accountId);
                    displayName = active.name;
                    profileAvatar = active.avatar;
                    const prefs = normalizePrefs(active.prefs);
                    captionsOn = prefs.captionsOn;
                    micOn = await webrtc.toggleMic(prefs.micOn);
                    camOn = await webrtc.toggleCam(prefs.camOn);
                    if (lobbyNameInput) lobbyNameInput.value = displayName;
                    renderLobbyIdentity();
                    renderLobbyMediaState();
                    showToast(t('toast.accountRemoved'));
                }
            );
        }

        const closeLobbyProfileDropdown = () => {
            lobbyProfileDropdown?.classList.add('hidden');
            lobbyProfileBtn?.classList.remove('active');
        };

        lobbyProfileBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            document.querySelectorAll('.lang-dropdown').forEach((m) => m.classList.add('hidden'));
            document.querySelectorAll('[data-lang-toggle]').forEach((b) => {
                b.classList.remove('active');
                b.setAttribute('aria-expanded', 'false');
            });
            const wasHidden = lobbyProfileDropdown?.classList.contains('hidden');
            if (wasHidden) {
                renderLobbyIdentity();
                lobbyProfileDropdown?.classList.remove('hidden');
                lobbyProfileBtn?.classList.add('active');
            } else {
                closeLobbyProfileDropdown();
            }
        });

        lobbyProfileDropdown?.addEventListener('click', (e) => e.stopPropagation());
        document.addEventListener('click', () => closeLobbyProfileDropdown());

        lobbyAddAccountBtn?.addEventListener('click', async () => {
            const created = createIndependentAccount();
            displayName = created.name;
            profileAvatar = created.avatar;
            const prefs = normalizePrefs(created.prefs);
            captionsOn = prefs.captionsOn;
            micOn = await webrtc.toggleMic(prefs.micOn);
            camOn = await webrtc.toggleCam(prefs.camOn);
            if (lobbyNameInput) lobbyNameInput.value = displayName;
            renderLobbyIdentity();
            renderLobbyMediaState();
            showToast(t('toast.accountCreated', { name: displayName }));
        });

        const triggerLobbyPhotoPicker = () => lobbyAvatarInput?.click();
        lobbyChangePhotoBtn?.addEventListener('click', triggerLobbyPhotoPicker);
        lobbyDropdownAvatar?.addEventListener('click', triggerLobbyPhotoPicker);

        lobbyAvatarInput?.addEventListener('change', async () => {
            const file = lobbyAvatarInput.files?.[0];
            lobbyAvatarInput.value = '';
            if (!file) return;
            try {
                const resized = await resizeAvatarFile(file, 160);
                profileAvatar = saveStoredAvatar(resized);
                renderLobbyIdentity();
                showToast(t('toast.photoUpdated'));
            } catch (err) {
                showToast(err.message || t('toast.photoFailed'));
            }
        });

        lobbyRemovePhotoBtn?.addEventListener('click', () => {
            profileAvatar = clearStoredAvatar();
            renderLobbyIdentity();
            showToast(t('toast.photoRemoved'));
        });

        function renderLobbyMediaState() {
            if (lobbyMicBtn) {
                lobbyMicBtn.classList.toggle('off', !micOn);
                lobbyMicBtn.innerHTML = micOn ? ICONS.micOn : ICONS.micOff;
                lobbyMicBtn.title = micOn ? t('ctrl.micOff') : t('ctrl.micOn');
            }
            if (lobbyCamBtn) {
                lobbyCamBtn.classList.toggle('off', !camOn);
                lobbyCamBtn.innerHTML = camOn ? ICONS.camOn : ICONS.camOff;
                lobbyCamBtn.title = camOn ? t('ctrl.camOff') : t('ctrl.camOn');
            }
            if (lobbyCamOff) {
                lobbyCamOff.classList.toggle('hidden', camOn && webrtc.localStream.getVideoTracks().length > 0);
            }
            if (lobbyMicDot) {
                lobbyMicDot.classList.toggle('muted', !micOn);
            }
            if (lobbyMicLabel) {
                lobbyMicLabel.textContent = micOn ? t('lobby.micOn') : t('lobby.micMuted');
            }
        }

        if (lobbyNameInput) {
            lobbyNameInput.value = displayName;
            lobbyNameInput.addEventListener('input', () => {
                displayName = saveStoredName(lobbyNameInput.value);
                renderLobbyIdentity();
            });
        }
        renderLobbyIdentity();
        renderLobbyMediaState();

        async function startLobbyPreview() {
            lastLobbyStatusKey = 'lobby.checkingMedia';
            if (lobbyStatusNote) lobbyStatusNote.textContent = t(lastLobbyStatusKey);
            const savedPrefs = getAccountPrefs();
            const res = await webrtc.initLocalMedia({
                micOn: savedPrefs.micOn,
                camOn: savedPrefs.camOn,
                audioDeviceId: settingsModal.selectedAudioInput,
                videoDeviceId: settingsModal.selectedVideoInput,
            });
            micOn = webrtc.micOn;
            camOn = webrtc.camOn;
            renderLobbyMediaState();

            if (res.error) {
                lastLobbyStatusKey = 'lobby.noHardware';
            } else if (!res.hasVideo && res.hasAudio) {
                lastLobbyStatusKey = 'lobby.micReadyOnly';
            } else if (res.hasVideo && !res.hasAudio) {
                lastLobbyStatusKey = 'lobby.camReadyOnly';
            } else {
                lastLobbyStatusKey = 'lobby.mediaReady';
            }
            if (lobbyStatusNote) {
                lobbyStatusNote.textContent = t(lastLobbyStatusKey);
            }

            syncCameraFlipButtons();
            if (!webrtc.canScreenShare() && lobbyPresentBtn) {
                lobbyPresentBtn.classList.add('hidden');
            }
        }

        async function syncCameraFlipButtons() {
            const hasMulti = await webrtc.hasMultipleCameras();
            lobbyFlipCamBtn?.classList.toggle('hidden', !hasMulti);
            mobileFlipCamBtn?.classList.toggle('hidden', !hasMulti);
        }

        async function handleFlipCamera() {
            const res = await webrtc.flipCamera();
            if (!res.success) {
                showToast(t('toast.noOtherCamera'));
                return;
            }
            const isRear = res.facingMode === 'environment';
            lobbyVideo?.classList.toggle('no-mirror', isRear);
            const localTile = tileElements.get(localPeerId);
            if (localTile) {
                localTile.classList.toggle('rear-camera', isRear);
            }
            showToast(isRear ? t('toast.switchedRear') : t('toast.switchedFront'));
        }

        if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
            navigator.mediaDevices.addEventListener('devicechange', () => syncCameraFlipButtons());
        }

        lobbyMicBtn?.addEventListener('click', async () => {
            micOn = await webrtc.toggleMic(!micOn);
            saveAccountPrefs({ micOn });
            renderLobbyMediaState();
        });

        lobbyCamBtn?.addEventListener('click', async () => {
            camOn = await webrtc.toggleCam(!camOn);
            saveAccountPrefs({ camOn });
            renderLobbyMediaState();
        });

        lobbyFlipCamBtn?.addEventListener('click', handleFlipCamera);
        mobileFlipCamBtn?.addEventListener('click', handleFlipCamera);

        lobbyCopyCodeBtn?.addEventListener('click', async () => {
            const ok = await copyToClipboard(roomUrl);
            showToast(ok ? t('toast.joiningLinkCopied') : t('toast.couldNotCopy'));
        });

        lobbySettingsBtn?.addEventListener('click', () => settingsModal.open('audio'));

        lobbyJoinBtn?.addEventListener('click', () => enterMeeting(false));
        lobbyPresentBtn?.addEventListener('click', () => {
            if (!webrtc.canScreenShare()) {
                showToast(t('toast.screenUnsupportedMobile'));
                return;
            }
            enterMeeting(true);
        });

        // ---------------------------------------------------------------------
        // Entering the Active Meeting
        // ---------------------------------------------------------------------

        async function enterMeeting(startPresenting = false) {
            webrtc.resumeAudioContext();
            displayName = saveStoredName(lobbyNameInput ? lobbyNameInput.value : displayName);
            lobbyJoinBtn.disabled = true;
            lobbyPresentBtn.disabled = true;

            try {
                // Ensure room file exists via validate
                await fetch('api/room.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'validate', code: roomCode }),
                }).catch(() => {});

                currentView = 'meeting';
                lobbyView.classList.add('hidden');
                exitView.classList.add('hidden');
                meetingView.classList.remove('hidden');

                // Live meeting clock & elapsed duration
                const updateMeetingClock = () => {
                    if (meetingClockEl) {
                        meetingClockEl.textContent = formatShortTime(new Date());
                    }
                };
                updateMeetingClock();
                if (meetingClockTimer) clearInterval(meetingClockTimer);
                meetingClockTimer = setInterval(updateMeetingClock, 15000);

                meetingSeconds = 0;
                const renderElapsed = () => {
                    const label = formatDuration(meetingSeconds);
                    if (meetingDurationEl) meetingDurationEl.textContent = label;
                    if (mobileMeetingDurationEl) mobileMeetingDurationEl.textContent = label;
                };
                renderElapsed();
                if (meetingDurationTimer) clearInterval(meetingDurationTimer);
                meetingDurationTimer = setInterval(() => {
                    meetingSeconds++;
                    renderElapsed();
                }, 1000);

                // Seed local participant immediately so user sees themselves right away
                updateLocalParticipantRecord();
                updateControlBarUI();

                await signaling.join({
                    name: displayName,
                    avatar: profileAvatar,
                    micOn,
                    camOn,
                    screenSharing: false,
                    handRaised: false,
                });

                if (captionsOn) {
                    speechStatusMessage = micOn
                        ? t('captions.starting')
                        : t('captions.muted');
                    startSpeechRecognition();
                    renderCaptionsBar();
                }

                if (startPresenting) {
                    await toggleScreenShare(true);
                }
            } catch (err) {
                showToast(err.message || t('toast.joinFailed'));
                currentView = 'lobby';
                meetingView.classList.add('hidden');
                lobbyView.classList.remove('hidden');
                lobbyJoinBtn.disabled = false;
                lobbyPresentBtn.disabled = false;
            }
        }

        function updateLocalParticipantRecord() {
            participantsMap.set(localPeerId, {
                peerId: localPeerId,
                name: displayName,
                avatar: profileAvatar,
                micOn,
                camOn,
                screenSharing,
                handRaised,
                isLocal: true,
            });
            ensureTile(participantsMap.get(localPeerId));
            attachStreamToTile(localPeerId, webrtc.getActiveLocalStream(), true);
            layoutVideoGrid();
            renderPeopleDrawer();
        }

        // ---------------------------------------------------------------------
        // Participant & Video Grid Rendering
        // ---------------------------------------------------------------------

        function handleParticipantsUpdate(list) {
            const seen = new Set();

            for (const p of list) {
                if (!p || !p.peerId) continue;
                seen.add(p.peerId);
                const isLocal = p.peerId === localPeerId;
                const record = isLocal
                    ? { ...p, name: displayName, avatar: profileAvatar, micOn, camOn, screenSharing, handRaised, isLocal: true }
                    : { ...p, isLocal: false };
                participantsMap.set(p.peerId, record);
                ensureTile(record);

                if (isLocal) {
                    attachStreamToTile(localPeerId, webrtc.getActiveLocalStream(), true);
                } else if (remoteStreams.has(p.peerId)) {
                    attachStreamToTile(p.peerId, remoteStreams.get(p.peerId), false);
                }
            }

            // Remove departed participants
            for (const pid of Array.from(participantsMap.keys())) {
                if (!seen.has(pid) && pid !== localPeerId) {
                    participantsMap.delete(pid);
                    removeTile(pid);
                    if (pinnedPeerId === pid) {
                        pinnedPeerId = null;
                    }
                }
            }

            webrtc.syncPeers(list);
            layoutVideoGrid();
            renderPeopleDrawer();
            updateActiveSpeakerUI();
        }

        function ensureTile(participant) {
            const pid = participant.peerId;
            let tile = tileElements.get(pid);

            if (!tile) {
                tile = document.createElement('div');
                tile.className = 'video-tile';
                tile.dataset.peerId = pid;

                tile.innerHTML = `
                    <video autoplay playsinline ${participant.isLocal ? 'muted' : ''}></video>
                    <div class="tile-avatar-placeholder">
                        <div class="avatar-circle avatar-lg tile-avatar-circle"></div>
                    </div>
                    <div class="tile-hand-badge" title="${escapeHtml(t('ctrl.handLabel'))}">${escapeHtml(t('meeting.handRaisedBadge'))}</div>
                    <div class="tile-actions">
                        <button type="button" class="tile-action-btn tile-pin-btn" title="${escapeHtml(t('meeting.pin'))}">${ICONS.pin}</button>
                        <button type="button" class="tile-action-btn tile-pip-btn" title="${escapeHtml(t('meeting.pip'))}">${ICONS.pip}</button>
                        <button type="button" class="tile-action-btn tile-fs-btn" title="${escapeHtml(t('meeting.fullscreen'))}">${ICONS.fullscreen}</button>
                    </div>
                    <div class="tile-name-bar">
                        <span class="tile-mic-indicator"></span>
                        <span class="tile-name-text"></span>
                    </div>
                `;

                const pinBtn = tile.querySelector('.tile-pin-btn');
                const pipBtn = tile.querySelector('.tile-pip-btn');
                const fsBtn = tile.querySelector('.tile-fs-btn');
                const videoEl = tile.querySelector('video');

                pinBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    pinnedPeerId = pinnedPeerId === pid ? null : pid;
                    layoutVideoGrid();
                });

                pipBtn.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    try {
                        if (!document.pictureInPictureEnabled) {
                            showToast(t('toast.pipUnsupported'));
                            return;
                        }
                        if (document.pictureInPictureElement === videoEl) {
                            await document.exitPictureInPicture();
                        } else if (videoEl.readyState >= 1) {
                            await videoEl.requestPictureInPicture();
                        } else {
                            showToast(t('toast.pipNoVideo'));
                        }
                    } catch (err) {
                        showToast(t('toast.pipFailed'));
                    }
                });

                fsBtn.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    try {
                        if (document.fullscreenElement === tile) {
                            await document.exitFullscreen();
                        } else if (tile.requestFullscreen) {
                            await tile.requestFullscreen();
                        }
                    } catch (err) {
                        showToast(t('toast.fullscreenUnavailable'));
                    }
                });

                // Touch-friendly tap on tile reveals Pin / PiP / Fullscreen controls on phones & tablets
                tile.addEventListener('click', (e) => {
                    if (e.target.closest('.tile-actions')) return;
                    const wasOpen = tile.classList.contains('tile-touch-open');
                    for (const t of tileElements.values()) {
                        t.classList.remove('tile-touch-open');
                    }
                    if (!wasOpen) {
                        tile.classList.add('tile-touch-open');
                    }
                });

                tileElements.set(pid, tile);
            }

            // Update tile visual metadata without replacing video srcObject
            const avatarCircle = tile.querySelector('.tile-avatar-circle');
            const nameText = tile.querySelector('.tile-name-text');
            const micInd = tile.querySelector('.tile-mic-indicator');
            const pinBtn = tile.querySelector('.tile-pin-btn');

            if (avatarCircle) {
                renderAvatarElement(avatarCircle, participant.name, participant.avatar || '');
            }

            if (nameText) {
                const suffix = participant.isLocal ? t('meeting.youSuffix') : '';
                const presentingTag = participant.screenSharing ? t('meeting.presentingSuffix') : '';
                nameText.textContent = `${participant.name}${suffix}${presentingTag}`;
            }

            const handBadge = tile.querySelector('.tile-hand-badge');
            if (handBadge) {
                handBadge.textContent = t('meeting.handRaisedBadge');
            }
            const pipActionBtn = tile.querySelector('.tile-pip-btn');
            if (pipActionBtn) pipActionBtn.title = t('meeting.pip');
            const fsActionBtn = tile.querySelector('.tile-fs-btn');
            if (fsActionBtn) fsActionBtn.title = t('meeting.fullscreen');

            if (micInd) {
                micInd.classList.toggle('muted', !participant.micOn);
                micInd.innerHTML = participant.micOn ? ICONS.micOn : ICONS.micOff;
            }

            const hasVideoStream = participant.isLocal
                ? (participant.screenSharing || (participant.camOn && webrtc.localStream.getVideoTracks().length > 0))
                : (participant.screenSharing || participant.camOn);

            tile.classList.toggle('camera-off', !hasVideoStream);
            tile.classList.toggle('local-camera', Boolean(participant.isLocal && !participant.screenSharing));
            tile.classList.toggle('rear-camera', Boolean(participant.isLocal && !participant.screenSharing && webrtc.facingMode === 'environment'));
            tile.classList.toggle('screen-share', Boolean(participant.screenSharing));
            tile.classList.toggle('hand-raised', Boolean(participant.handRaised));
            tile.classList.toggle('is-pinned', pinnedPeerId === pid);
            if (pinBtn) {
                pinBtn.classList.toggle('active', pinnedPeerId === pid);
                pinBtn.title = pinnedPeerId === pid ? t('meeting.unpin') : t('meeting.pin');
            }

            return tile;
        }

        function attachStreamToTile(peerId, stream, isLocal) {
            const tile = tileElements.get(peerId);
            if (!tile || !stream) return;
            const videoEl = tile.querySelector('video');
            if (!videoEl) return;

            if (videoEl.srcObject !== stream) {
                videoEl.srcObject = stream;
                videoEl.muted = Boolean(isLocal);
                if (!isLocal && settingsModal.selectedAudioOutput && typeof videoEl.setSinkId === 'function') {
                    videoEl.setSinkId(settingsModal.selectedAudioOutput).catch(() => {});
                }
                videoEl.play().catch(() => {});
            }
        }

        function applySpeakerToAllRemoteVideos(deviceId) {
            if (!deviceId) return;
            for (const [pid, tile] of tileElements.entries()) {
                if (pid === localPeerId) continue;
                const videoEl = tile.querySelector('video');
                if (videoEl && typeof videoEl.setSinkId === 'function') {
                    videoEl.setSinkId(deviceId).catch(() => {});
                }
            }
        }

        function removeTile(peerId) {
            const tile = tileElements.get(peerId);
            if (tile) {
                const videoEl = tile.querySelector('video');
                if (videoEl) videoEl.srcObject = null;
                tile.remove();
                tileElements.delete(peerId);
            }
        }

        function layoutVideoGrid() {
            if (!videoGrid) return;

            const orderedIds = Array.from(tileElements.keys());
            const count = orderedIds.length;

            // Update pin states on all tiles
            for (const [pid, tile] of tileElements.entries()) {
                tile.classList.toggle('is-pinned', pinnedPeerId === pid);
                const pinBtn = tile.querySelector('.tile-pin-btn');
                if (pinBtn) {
                    pinBtn.classList.toggle('active', pinnedPeerId === pid);
                    pinBtn.title = pinnedPeerId === pid ? t('meeting.unpin') : t('meeting.pin');
                }
            }

            // Reset layout classes
            videoGrid.classList.remove('grid-1', 'grid-2', 'grid-3', 'grid-4', 'grid-many', 'has-pinned');

            if (pinnedPeerId && tileElements.has(pinnedPeerId) && count > 1) {
                videoGrid.classList.add('has-pinned');

                let mainSlot = videoGrid.querySelector('.pinned-main-slot');
                let sideRail = videoGrid.querySelector('.pinned-side-rail');
                if (!mainSlot || !sideRail) {
                    videoGrid.innerHTML = '';
                    mainSlot = document.createElement('div');
                    mainSlot.className = 'pinned-main-slot';
                    sideRail = document.createElement('div');
                    sideRail.className = 'pinned-side-rail';
                    videoGrid.appendChild(mainSlot);
                    videoGrid.appendChild(sideRail);
                }

                const pinnedTile = tileElements.get(pinnedPeerId);
                if (pinnedTile.parentElement !== mainSlot) {
                    mainSlot.appendChild(pinnedTile);
                }

                orderedIds.forEach((pid) => {
                    if (pid === pinnedPeerId) return;
                    const t = tileElements.get(pid);
                    if (t && t.parentElement !== sideRail) {
                        sideRail.appendChild(t);
                    }
                });
                return;
            }

            // Standard grid layout
            const oldMain = videoGrid.querySelector('.pinned-main-slot');
            const oldRail = videoGrid.querySelector('.pinned-side-rail');
            if (oldMain || oldRail) {
                orderedIds.forEach((pid) => {
                    const t = tileElements.get(pid);
                    if (t) videoGrid.appendChild(t);
                });
                oldMain?.remove();
                oldRail?.remove();
            }

            orderedIds.forEach((pid) => {
                const t = tileElements.get(pid);
                if (t && t.parentElement !== videoGrid) {
                    videoGrid.appendChild(t);
                }
            });

            if (count <= 1) videoGrid.classList.add('grid-1');
            else if (count === 2) videoGrid.classList.add('grid-2');
            else if (count === 3) videoGrid.classList.add('grid-3');
            else if (count === 4) videoGrid.classList.add('grid-4');
            else videoGrid.classList.add('grid-many');
        }

        function updateActiveSpeakerUI() {
            for (const [pid, tile] of tileElements.entries()) {
                const participant = participantsMap.get(pid);
                const isSpeaking = Boolean(participant && participant.micOn && speakingPeers.has(pid));
                tile.classList.toggle('active-speaker', isSpeaking);
                const micInd = tile.querySelector('.tile-mic-indicator');
                if (micInd) {
                    micInd.classList.toggle('speaking', isSpeaking);
                }
            }
        }

        // ---------------------------------------------------------------------
        // Meeting Controls
        // ---------------------------------------------------------------------

        function updateControlBarUI() {
            if (ctrlMicBtn) {
                ctrlMicBtn.classList.toggle('is-off', !micOn);
                ctrlMicBtn.innerHTML = micOn ? ICONS.micOn : ICONS.micOff;
                ctrlMicBtn.title = micOn ? t('ctrl.micOff') : t('ctrl.micOn');
            }
            if (ctrlCamBtn) {
                ctrlCamBtn.classList.toggle('is-off', !camOn);
                ctrlCamBtn.innerHTML = camOn ? ICONS.camOn : ICONS.camOff;
                ctrlCamBtn.title = camOn ? t('ctrl.camOff') : t('ctrl.camOn');
            }
            if (ctrlCaptionsBtn) {
                ctrlCaptionsBtn.classList.toggle('is-active', captionsOn);
                ctrlCaptionsBtn.title = captionsOn ? t('ctrl.captionsOff') : t('ctrl.captionsOn');
            }
            if (ctrlHandBtn) {
                ctrlHandBtn.classList.toggle('is-active', handRaised);
                ctrlHandBtn.title = handRaised ? t('ctrl.handLowerTitle') : t('ctrl.handRaiseTitle');
            }
            if (ctrlRecordBtn) {
                ctrlRecordBtn.title = isRecording ? t('ctrl.recordStopTitle') : t('ctrl.recordStartTitle');
            }
            updateScreenShareUI();
            updateMoreButtonIndicator();
        }

        function updateMoreButtonIndicator() {
            const hasActiveSecondary = Boolean(captionsOn || handRaised || screenSharing || isRecording);
            ctrlMoreDot?.classList.toggle('hidden', !hasActiveSecondary);
        }

        function setOverflowMenuOpen(open) {
            if (!ctrlOverflowGroup) return;
            ctrlOverflowGroup.classList.toggle('open', open);
            ctrlMoreBtn?.classList.toggle('is-active', open);
            ctrlMoreBtn?.setAttribute('aria-expanded', open ? 'true' : 'false');
        }

        function updateScreenShareUI() {
            if (ctrlScreenBtn) {
                ctrlScreenBtn.classList.toggle('is-active', screenSharing);
                ctrlScreenBtn.title = screenSharing ? t('ctrl.stopPresentTitle') : t('ctrl.presentTitle');
            }
            if (presentingBanner) {
                presentingBanner.classList.toggle('hidden', !screenSharing);
            }
            updateMoreButtonIndicator();
        }

        async function handleToggleMic() {
            webrtc.resumeAudioContext();
            micOn = await webrtc.toggleMic(!micOn);
            saveAccountPrefs({ micOn });
            signaling.updateState({ micOn });
            updateControlBarUI();
            updateLocalParticipantRecord();
            if (captionsOn) {
                if (micOn) {
                    speechStatusMessage = t('captions.listeningShort');
                    startSpeechRecognition();
                } else {
                    speechStatusMessage = t('captions.muted');
                    stopSpeechRecognition();
                }
                renderCaptionsBar();
            }
        }

        async function handleToggleCam() {
            camOn = await webrtc.toggleCam(!camOn);
            saveAccountPrefs({ camOn });
            signaling.updateState({ camOn });
            updateControlBarUI();
            updateLocalParticipantRecord();
        }

        async function toggleScreenShare(forceStart = false) {
            if (!screenSharing || forceStart) {
                try {
                    await webrtc.startScreenShare();
                    screenSharing = true;
                    updateScreenShareUI();
                    updateLocalParticipantRecord();
                    await signaling.sendScreenShare(true);
                    showToast(t('toast.screenPresenting'));
                } catch (err) {
                    if (err.name !== 'NotAllowedError') {
                        showToast(err.message || t('toast.screenFailed'));
                    }
                }
            } else {
                await webrtc.stopScreenShare(false);
                screenSharing = false;
                updateScreenShareUI();
                updateLocalParticipantRecord();
                await signaling.sendScreenShare(false);
                showToast(t('toast.screenStopped'));
            }
        }

        async function handleToggleHand() {
            handRaised = !handRaised;
            updateControlBarUI();
            updateLocalParticipantRecord();
            await signaling.sendHandRaise(handRaised).catch(() => {});
            showToast(handRaised ? t('toast.handRaised') : t('toast.handLowered'));
        }

        // ---------------------------------------------------------------------
        // Live Captions (SpeechRecognition API + Remote Sync)
        // ---------------------------------------------------------------------

        function renderCaptionsBar() {
            if (!captionsBar) return;
            const shouldShow = captionsOn || captionLines.length > 0;
            captionsBar.classList.toggle('hidden', !shouldShow);
            if (!shouldShow) return;

            if (captionLines.length === 0) {
                captionsBar.innerHTML = `<div class="caption-empty">${escapeHtml(speechStatusMessage)}</div>`;
                return;
            }

            captionsBar.innerHTML = captionLines
                .slice(-3)
                .map((item) => `
                    <div class="caption-line ${item.isFinal ? '' : 'interim'}">
                        <span class="caption-speaker">${escapeHtml(item.speaker)}:</span>
                        <span class="caption-text">${escapeHtml(item.text)}</span>
                    </div>
                `)
                .join('');
            captionsBar.scrollTop = captionsBar.scrollHeight;
        }

        function pushCaptionLine(speaker, text, isFinal = true) {
            const clean = (text || '').trim();
            if (!clean) return;

            const last = captionLines[captionLines.length - 1];
            if (last && last.speaker === speaker && !last.isFinal) {
                last.text = clean;
                last.isFinal = isFinal;
                last.ts = Date.now();
            } else if (last && last.speaker === speaker && last.isFinal && last.text === clean && (Date.now() - last.ts) < 2500) {
                return;
            } else {
                captionLines.push({ speaker, text: clean, isFinal, ts: Date.now() });
                if (captionLines.length > 12) {
                    captionLines.shift();
                }
            }

            renderCaptionsBar();

            if (captionFadeTimer) clearTimeout(captionFadeTimer);
            captionFadeTimer = setTimeout(() => {
                captionLines.length = 0;
                renderCaptionsBar();
            }, 10000);
        }

        function resolveRecognitionLang() {
            if (window.MeetI18n) {
                return window.MeetI18n.getSpeechLang();
            }
            const navLang = (navigator.language || 'en-US').trim();
            if (!navLang || /^en(-|$)/i.test(navLang)) {
                return 'en-US';
            }
            return navLang;
        }

        let recognitionLangOverride = null;

        function scheduleSpeechRestart(delayMs = 250) {
            if (speechRestartTimer) {
                clearTimeout(speechRestartTimer);
                speechRestartTimer = null;
            }
            if (!captionsOn || currentView !== 'meeting' || !micOn) return;
            speechRestartTimer = setTimeout(() => {
                speechRestartTimer = null;
                if (captionsOn && currentView === 'meeting' && micOn) {
                    startSpeechRecognition();
                }
            }, delayMs);
        }

        function startSpeechRecognition() {
            const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SpeechRec) {
                showToast(t('captions.unsupported'));
                captionsOn = false;
                updateControlBarUI();
                return;
            }

            if (!micOn) {
                speechStatusMessage = t('captions.muted');
                renderCaptionsBar();
                return;
            }

            stopSpeechRecognition();

            const rec = new SpeechRec();
            rec.continuous = true;
            rec.interimResults = true;
            rec.maxAlternatives = 1;
            rec.lang = recognitionLangOverride || resolveRecognitionLang();

            let lastError = null;

            rec.onstart = () => {
                speechStatusMessage = t('captions.listening');
                if (captionLines.length === 0) {
                    renderCaptionsBar();
                }
            };

            rec.onresult = (event) => {
                if (!micOn) return;

                let interimCombined = '';
                for (let i = event.resultIndex; i < event.results.length; i++) {
                    const result = event.results[i];
                    const transcript = (result[0]?.transcript || '').trim();
                    if (!transcript) continue;

                    if (result.isFinal) {
                        pushCaptionLine(displayName, transcript, true);
                        signaling.sendCaption(transcript, true).catch(() => {});
                        lastInterimSentAt = Date.now();
                    } else {
                        interimCombined += (interimCombined ? ' ' : '') + transcript;
                    }
                }

                if (interimCombined) {
                    pushCaptionLine(displayName, interimCombined, false);
                    const now = Date.now();
                    if (now - lastInterimSentAt > 900) {
                        lastInterimSentAt = now;
                        signaling.sendCaption(interimCombined, false).catch(() => {});
                    }
                }
            };

            rec.onerror = (event) => {
                lastError = event.error;

                if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
                    captionsOn = false;
                    speechStatusMessage = t('captions.denied');
                    updateControlBarUI();
                    renderCaptionsBar();
                    showToast(t('toast.captionsDenied'));
                } else if (event.error === 'language-not-supported') {
                    recognitionLangOverride = 'en-US';
                } else if (event.error === 'network') {
                    speechStatusMessage = t('captions.networkError');
                    if (captionLines.length === 0) renderCaptionsBar();
                } else if (event.error === 'audio-capture') {
                    speechStatusMessage = t('captions.noMic');
                    if (captionLines.length === 0) renderCaptionsBar();
                } else if (event.error === 'no-speech') {
                    // Normal when silent — will seamlessly restart in onend
                }
            };

            rec.onend = () => {
                if (speechRecognition === rec) {
                    speechRecognition = null;
                }
                if (captionsOn && currentView === 'meeting' && micOn) {
                    const retryDelay = lastError === 'network' || lastError === 'audio-capture' ? 1200 : 250;
                    scheduleSpeechRestart(retryDelay);
                }
            };

            try {
                speechRecognition = rec;
                rec.start();
            } catch (err) {
                speechRecognition = null;
                scheduleSpeechRestart(500);
            }
        }

        function stopSpeechRecognition() {
            if (speechRestartTimer) {
                clearTimeout(speechRestartTimer);
                speechRestartTimer = null;
            }
            if (speechRecognition) {
                const activeRec = speechRecognition;
                speechRecognition = null;
                try {
                    activeRec.onend = null;
                    activeRec.onerror = null;
                    activeRec.onresult = null;
                    activeRec.stop();
                } catch (_) {
                    // ignore
                }
            }
        }

        function handleToggleCaptions() {
            captionsOn = !captionsOn;
            saveAccountPrefs({ captionsOn });
            updateControlBarUI();
            if (captionsOn) {
                speechStatusMessage = micOn
                    ? t('captions.starting')
                    : t('captions.muted');
                startSpeechRecognition();
                renderCaptionsBar();
                if (captionsOn) showToast(t('toast.captionsOn'));
            } else {
                stopSpeechRecognition();
                captionLines.length = 0;
                renderCaptionsBar();
                showToast(t('toast.captionsOff'));
            }
        }

        // ---------------------------------------------------------------------
        // Emoji Reactions
        // ---------------------------------------------------------------------

        function showFloatingReaction(emoji, senderName) {
            if (!reactionsOverlay) return;
            const el = document.createElement('div');
            el.className = 'floating-reaction';
            const leftPct = 12 + Math.floor(Math.random() * 76);
            el.style.left = `${leftPct}%`;
            el.innerHTML = `
                <span class="floating-reaction-emoji">${escapeHtml(emoji)}</span>
                <span class="floating-reaction-sender">${escapeHtml(senderName)}</span>
            `;
            reactionsOverlay.appendChild(el);
            setTimeout(() => el.remove(), 3300);
        }

        ctrlReactionsBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            setOverflowMenuOpen(false);
            reactionPopup?.classList.toggle('hidden');
            ctrlReactionsBtn.classList.toggle('is-active', !reactionPopup.classList.contains('hidden'));
        });

        reactionPopup?.addEventListener('click', async (e) => {
            const btn = e.target.closest('.reaction-choice-btn');
            if (!btn) return;
            const emoji = btn.dataset.emoji;
            const label = btn.dataset.label || '';
            showFloatingReaction(emoji, displayName);
            await signaling.sendReaction(emoji, label).catch(() => {});
        });

        ctrlMoreBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            reactionPopup?.classList.add('hidden');
            ctrlReactionsBtn?.classList.remove('is-active');
            const isOpen = ctrlOverflowGroup?.classList.contains('open');
            setOverflowMenuOpen(!isOpen);
        });

        closeOverflowBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            setOverflowMenuOpen(false);
        });

        ctrlOverflowGroup?.addEventListener('click', (e) => {
            e.stopPropagation();
            if (e.target.closest('.ctrl-btn') && !e.target.closest('#ctrlReactionsBtn')) {
                setOverflowMenuOpen(false);
            }
        });

        document.addEventListener('click', (e) => {
            if (reactionPopup && !reactionPopup.classList.contains('hidden')) {
                if (!e.target.closest('#reactionPopup') && !e.target.closest('#ctrlReactionsBtn')) {
                    reactionPopup.classList.add('hidden');
                    ctrlReactionsBtn?.classList.remove('is-active');
                }
            }
            if (ctrlOverflowGroup && ctrlOverflowGroup.classList.contains('open')) {
                if (!e.target.closest('#ctrlOverflowGroup') && !e.target.closest('#ctrlMoreBtn')) {
                    setOverflowMenuOpen(false);
                }
            }
        });

        // ---------------------------------------------------------------------
        // Meeting Recording (MediaRecorder API -> WebM download)
        // ---------------------------------------------------------------------

        function toggleRecording() {
            if (isRecording) {
                stopRecording();
            } else {
                startRecording();
            }
        }

        function startRecording() {
            if (typeof MediaRecorder === 'undefined') {
                showToast(t('toast.recUnsupported'));
                return;
            }

            const streamToRecord = webrtc.getActiveLocalStream();
            if (!streamToRecord || streamToRecord.getTracks().length === 0) {
                showToast(t('toast.recNeedMedia'));
                return;
            }

            const preferredTypes = [
                'video/webm;codecs=vp9,opus',
                'video/webm;codecs=vp8,opus',
                'video/webm',
                'audio/webm',
            ];
            let mimeType = '';
            for (const type of preferredTypes) {
                if (MediaRecorder.isTypeSupported(type)) {
                    mimeType = type;
                    break;
                }
            }

            try {
                recordedChunks = [];
                mediaRecorder = mimeType
                    ? new MediaRecorder(streamToRecord, { mimeType })
                    : new MediaRecorder(streamToRecord);

                mediaRecorder.ondataavailable = (event) => {
                    if (event.data && event.data.size > 0) {
                        recordedChunks.push(event.data);
                    }
                };

                mediaRecorder.onstop = () => {
                    if (recordedChunks.length > 0) {
                        const blob = new Blob(recordedChunks, { type: mimeType || 'video/webm' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
                        a.href = url;
                        a.download = `GoogleMeet-${roomCode}-${stamp}.webm`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        setTimeout(() => URL.revokeObjectURL(url), 5000);
                        showToast(t('toast.recSaved'));
                    }
                    recordedChunks = [];
                };

                mediaRecorder.start(1000);
                isRecording = true;
                recSeconds = 0;
                if (recTimerEl) recTimerEl.textContent = '00:00';
                recBadge?.classList.remove('hidden');
                ctrlRecordBtn?.classList.add('is-recording');
                if (ctrlRecordBtn) ctrlRecordBtn.title = t('ctrl.recordStopTitle');
                updateMoreButtonIndicator();

                recTimerInterval = setInterval(() => {
                    recSeconds++;
                    if (recTimerEl) recTimerEl.textContent = formatDuration(recSeconds);
                }, 1000);

                showToast(t('toast.recStarted'));
            } catch (err) {
                showToast(t('toast.recFailed', { reason: err.message || 'unsupported tracks' }));
            }
        }

        function stopRecording() {
            isRecording = false;
            if (recTimerInterval) {
                clearInterval(recTimerInterval);
                recTimerInterval = null;
            }
            recBadge?.classList.add('hidden');
            ctrlRecordBtn?.classList.remove('is-recording');
            if (ctrlRecordBtn) ctrlRecordBtn.title = t('ctrl.recordStartTitle');
            updateMoreButtonIndicator();

            if (mediaRecorder && mediaRecorder.state !== 'inactive') {
                try {
                    mediaRecorder.stop();
                } catch (_) {
                    // ignore
                }
            }
            mediaRecorder = null;
        }

        // ---------------------------------------------------------------------
        // Drawers: Meeting Details, People, In-call Chat
        // ---------------------------------------------------------------------

        function setActiveDrawer(name) {
            setOverflowMenuOpen(false);
            activeDrawer = activeDrawer === name ? null : name;

            drawerInfo?.classList.toggle('hidden', activeDrawer !== 'info');
            drawerPeople?.classList.toggle('hidden', activeDrawer !== 'people');
            drawerChat?.classList.toggle('hidden', activeDrawer !== 'chat');
            drawerBackdrop?.classList.toggle('hidden', !activeDrawer);

            toggleInfoDrawerBtn?.classList.toggle('active', activeDrawer === 'info');
            togglePeopleDrawerBtn?.classList.toggle('active', activeDrawer === 'people');
            toggleChatDrawerBtn?.classList.toggle('active', activeDrawer === 'chat');

            if (activeDrawer === 'chat') {
                unreadMessages = 0;
                updateUnreadBadge();
                if (window.innerWidth > 720) {
                    chatInput?.focus();
                }
            } else if (activeDrawer === 'people') {
                renderPeopleDrawer();
            }
        }

        toggleInfoDrawerBtn?.addEventListener('click', () => setActiveDrawer('info'));
        togglePeopleDrawerBtn?.addEventListener('click', () => setActiveDrawer('people'));
        toggleChatDrawerBtn?.addEventListener('click', () => setActiveDrawer('chat'));
        mobileTopRoomBtn?.addEventListener('click', () => setActiveDrawer('info'));
        drawerBackdrop?.addEventListener('click', () => setActiveDrawer(null));

        document.querySelectorAll('[data-close-drawer]').forEach((btn) => {
            btn.addEventListener('click', () => setActiveDrawer(null));
        });

        const handleCopyMeetingLink = async () => {
            const ok = await copyToClipboard(roomUrl);
            showToast(ok ? t('toast.joiningLinkCopied') : t('toast.couldNotCopy'));
        };
        copyJoinInfoBtn?.addEventListener('click', handleCopyMeetingLink);
        addOthersCopyBtn?.addEventListener('click', handleCopyMeetingLink);
        copyControlCodeBtn?.addEventListener('click', handleCopyMeetingLink);

        function renderPeopleDrawer() {
            const list = Array.from(participantsMap.values());
            const total = list.length;

            if (peopleCountBadge) peopleCountBadge.textContent = String(total);
            if (peopleDrawerCount) peopleDrawerCount.textContent = String(total);

            if (!peopleListEl) return;

            const query = (peopleSearchInput?.value || '').trim().toLowerCase();
            const filtered = query
                ? list.filter((p) => (p.name || '').toLowerCase().includes(query))
                : list;

            if (filtered.length === 0) {
                peopleListEl.innerHTML = `<div class="chat-notice">${escapeHtml(t('drawer.noPeopleFound'))}</div>`;
                return;
            }

            peopleListEl.innerHTML = filtered
                .map((p) => {
                    const color = getAvatarColor(p.name);
                    const initial = getInitial(p.name);
                    const safeAvatar = isValidAvatarDataUrl(p.avatar) ? p.avatar : '';
                    const avatarInner = safeAvatar
                        ? `<img src="${safeAvatar}" alt="${escapeHtml(p.name)}">`
                        : escapeHtml(initial);
                    const avatarStyle = safeAvatar ? 'background-color:transparent' : `background-color:${color}`;
                    const label = `${escapeHtml(p.name)}${p.isLocal ? escapeHtml(t('meeting.youSuffix')) : ''}`;
                    const handHtml = p.handRaised ? `<span title="${escapeHtml(t('ctrl.handLabel'))}">✋</span>` : '';
                    const micClass = p.micOn ? '' : 'muted';
                    const micSvg = p.micOn ? ICONS.micOn : ICONS.micOff;
                    return `
                        <div class="person-row">
                            <div class="person-info">
                                <div class="avatar-circle avatar-sm" style="${avatarStyle}">${avatarInner}</div>
                                <span class="person-name">${label}</span>
                            </div>
                            <div class="person-status-icons">
                                ${handHtml}
                                <span class="person-mic-icon ${micClass}" title="${escapeHtml(p.micOn ? t('lobby.micOn') : t('lobby.micMuted'))}">${micSvg}</span>
                            </div>
                        </div>
                    `;
                })
                .join('');
        }

        peopleSearchInput?.addEventListener('input', renderPeopleDrawer);

        // Chat Drawer
        function updateUnreadBadge() {
            if (!chatUnreadBadge) return;
            chatUnreadBadge.textContent = String(unreadMessages);
            chatUnreadBadge.classList.toggle('hidden', unreadMessages <= 0);
        }

        function appendChatMessage({ senderName, text, timestamp, isLocal }) {
            if (!chatMessagesEl) return;
            chatEmptyState?.classList.add('hidden');

            const timeLabel = formatShortTime(timestamp ? new Date(timestamp * 1000) : new Date());
            const msgEl = document.createElement('div');
            msgEl.className = `chat-msg ${isLocal ? 'local' : 'remote'}`;
            msgEl.innerHTML = `
                <div class="chat-msg-meta">
                    <span class="chat-msg-sender">${escapeHtml(isLocal ? t('drawer.you') : senderName)}</span>
                    <span class="chat-msg-time">${escapeHtml(timeLabel)}</span>
                </div>
                <div class="chat-msg-bubble">${escapeHtml(text)}</div>
            `;
            chatMessagesEl.appendChild(msgEl);
            chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
        }

        async function sendChatText(text) {
            const clean = (text || '').trim();
            if (!clean) return;

            appendChatMessage({
                senderName: displayName,
                text: clean,
                timestamp: Date.now() / 1000,
                isLocal: true,
            });

            if (chatInput) {
                chatInput.value = '';
                chatSendBtn.disabled = true;
            }

            await signaling.sendChat(clean).catch(() => {
                showToast(t('toast.chatSendFailed'));
            });
        }

        chatInput?.addEventListener('input', () => {
            if (chatSendBtn) {
                chatSendBtn.disabled = chatInput.value.trim().length === 0;
            }
        });

        chatForm?.addEventListener('submit', (e) => {
            e.preventDefault();
            sendChatText(chatInput?.value || '');
        });

        quickEmojiBtns.forEach((btn) => {
            btn.addEventListener('click', () => {
                const emoji = btn.dataset.emoji || btn.textContent.trim();
                if (!emoji) return;
                if (chatInput && chatInput.value.trim().length > 0) {
                    chatInput.value = `${chatInput.value} ${emoji}`;
                    chatInput.focus();
                    if (chatSendBtn) chatSendBtn.disabled = false;
                } else {
                    sendChatText(emoji);
                }
            });
        });

        // ---------------------------------------------------------------------
        // Incoming Remote Meeting Events
        // ---------------------------------------------------------------------

        function handleMeetingEvent(evt) {
            if (!evt || !evt.type) return;
            const isLocal = evt.peerId === localPeerId;

            switch (evt.type) {
                case 'chat':
                    if (!isLocal && evt.payload?.text) {
                        appendChatMessage({
                            senderName: evt.senderName || 'Participant',
                            text: evt.payload.text,
                            timestamp: evt.timestamp,
                            isLocal: false,
                        });
                        playNotificationChime();
                        if (activeDrawer !== 'chat') {
                            unreadMessages++;
                            updateUnreadBadge();
                        }
                    }
                    break;

                case 'reaction':
                    if (!isLocal && evt.payload?.emoji) {
                        showFloatingReaction(evt.payload.emoji, evt.senderName || 'Participant');
                    }
                    break;

                case 'caption':
                    if (!isLocal && evt.payload?.text) {
                        pushCaptionLine(evt.senderName || 'Participant', evt.payload.text, Boolean(evt.payload.isFinal));
                    }
                    break;

                case 'hand_raise':
                    if (!isLocal) {
                        const raised = Boolean(evt.payload?.raised);
                        if (raised) {
                            showToast(t('toast.remoteHandRaised', { name: evt.senderName || 'Participant' }));
                        }
                    }
                    break;

                case 'screen_share':
                    if (!isLocal) {
                        const sharing = Boolean(evt.payload?.sharing);
                        showToast(
                            sharing
                                ? t('toast.remotePresentingStart', { name: evt.senderName || 'Participant' })
                                : t('toast.remotePresentingStop', { name: evt.senderName || 'Participant' })
                        );
                    }
                    break;
            }
        }

        // Bind Bottom Control Bar
        ctrlMicBtn?.addEventListener('click', handleToggleMic);
        ctrlCamBtn?.addEventListener('click', handleToggleCam);
        ctrlCaptionsBtn?.addEventListener('click', handleToggleCaptions);
        ctrlScreenBtn?.addEventListener('click', () => toggleScreenShare(false));
        stopPresentingBannerBtn?.addEventListener('click', () => toggleScreenShare(false));
        ctrlHandBtn?.addEventListener('click', handleToggleHand);
        ctrlRecordBtn?.addEventListener('click', toggleRecording);
        ctrlSettingsBtn?.addEventListener('click', () => settingsModal.open('audio'));
        ctrlLeaveBtn?.addEventListener('click', () => leaveMeeting());

        // Keyboard Shortcuts (Ctrl+D Mic, Ctrl+E Cam, C Captions)
        document.addEventListener('keydown', (e) => {
            if (currentView !== 'meeting' && currentView !== 'lobby') return;

            const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
            const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable;

            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
                e.preventDefault();
                if (currentView === 'meeting') handleToggleMic();
                else lobbyMicBtn?.click();
                return;
            }

            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
                e.preventDefault();
                if (currentView === 'meeting') handleToggleCam();
                else lobbyCamBtn?.click();
                return;
            }

            if (!isTyping && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'c' && currentView === 'meeting') {
                e.preventDefault();
                handleToggleCaptions();
            }
        });

        // ---------------------------------------------------------------------
        // Module 07: Leaving the Meeting & Exit Screen
        // ---------------------------------------------------------------------

        async function leaveMeeting() {
            if (currentView === 'exit') return;
            currentView = 'exit';

            if (isRecording) {
                stopRecording();
            }
            stopSpeechRecognition();
            captionsOn = false;
            screenSharing = false;
            handRaised = false;

            if (meetingClockTimer) {
                clearInterval(meetingClockTimer);
                meetingClockTimer = null;
            }
            if (meetingDurationTimer) {
                clearInterval(meetingDurationTimer);
                meetingDurationTimer = null;
            }

            setOverflowMenuOpen(false);
            settingsModal.close();
            setActiveDrawer(null);

            await signaling.leave(false);
            webrtc.destroy();

            // Clear tiles
            for (const pid of Array.from(tileElements.keys())) {
                removeTile(pid);
            }
            participantsMap.clear();
            remoteStreams.clear();

            meetingView.classList.add('hidden');
            lobbyView.classList.add('hidden');
            exitView.classList.remove('hidden');

            startExitCountdown();
        }

        function startExitCountdown() {
            if (exitTimer) clearInterval(exitTimer);
            const total = 60;
            const ringCircumference = 97.4;
            let remaining = total;
            const renderCountdown = () => {
                if (exitCountdownNum) exitCountdownNum.textContent = String(remaining);
                if (exitCountdownText) exitCountdownText.textContent = t('exit.returning', { seconds: remaining });
                if (exitCountdownRing) {
                    const offset = ((total - remaining) / total) * ringCircumference;
                    exitCountdownRing.style.strokeDashoffset = String(offset);
                }
            };
            renderCountdown();

            exitTimer = setInterval(() => {
                remaining--;
                if (remaining <= 0) {
                    clearInterval(exitTimer);
                    window.location.href = 'index.php';
                    return;
                }
                renderCountdown();
            }, 1000);
        }

        exitRejoinBtn?.addEventListener('click', () => {
            if (exitTimer) clearInterval(exitTimer);
            window.location.href = `room.php?code=${encodeURIComponent(roomCode)}`;
        });

        exitHomeBtn?.addEventListener('click', () => {
            if (exitTimer) clearInterval(exitTimer);
            window.location.href = 'index.php';
        });

        // 5-star audio/video quality feedback
        const STAR_LABEL_KEYS = ['', 'exit.veryPoor', 'exit.poor', 'exit.average', 'exit.good', 'exit.excellent'];
        let selectedRating = 0;

        const highlightStars = (rating) => {
            starButtons.forEach((btn) => {
                const val = Number(btn.dataset.rating || 0);
                btn.classList.toggle('hovered', val <= rating);
            });
            if (starActiveLabel) {
                starActiveLabel.textContent = rating > 0 ? t(STAR_LABEL_KEYS[rating]) : '';
            }
        };

        starButtons.forEach((btn) => {
            const val = Number(btn.dataset.rating || 0);
            btn.addEventListener('mouseenter', () => {
                if (!selectedRating) highlightStars(val);
            });
            btn.addEventListener('mouseleave', () => {
                if (!selectedRating) highlightStars(0);
            });
            btn.addEventListener('click', () => {
                selectedRating = val;
                starButtons.forEach((b) => {
                    b.classList.toggle('selected', Number(b.dataset.rating || 0) <= val);
                });
                feedbackRatingWrap?.classList.add('hidden');
                feedbackThanksWrap?.classList.remove('hidden');
            });
        });

        // Clean exit if user closes tab/browser
        window.addEventListener('pagehide', () => {
            if (currentView === 'meeting') {
                signaling.leave(true);
                webrtc.destroy();
            }
        });

        // Live language switch updates for lobby, active call, captions & exit
        window.addEventListener('gm:langchange', (e) => {
            recognitionLangOverride = null;
            renderLobbyIdentity();
            renderLobbyMediaState();
            if (lobbyStatusNote && lastLobbyStatusKey) {
                lobbyStatusNote.textContent = t(lastLobbyStatusKey);
            }
            updateControlBarUI();
            for (const participant of participantsMap.values()) {
                ensureTile(participant);
            }
            renderPeopleDrawer();
            if (meetingClockEl && currentView === 'meeting') {
                meetingClockEl.textContent = formatShortTime(new Date());
            }
            if (captionsOn && currentView === 'meeting' && micOn) {
                speechStatusMessage = t('captions.listening');
                startSpeechRecognition();
                renderCaptionsBar();
            }
            if (!e.detail?.silent && e.detail?.meta?.label) {
                showToast(t('toast.langChanged', { lang: e.detail.meta.label }));
            }
        });

        // Kick off lobby camera/mic preview
        startLobbyPreview();
    }

    // Boot page-specific controller
    document.addEventListener('DOMContentLoaded', () => {
        if (document.getElementById('homePage')) {
            initHomePage();
        } else if (document.getElementById('roomPage')) {
            initRoomPage();
        }
    });
})();
