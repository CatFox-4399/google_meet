<?php
declare(strict_types=1);

$rawCode = (string)($_GET['code'] ?? $_GET['room'] ?? '');
$clean = strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $rawCode));

if (strlen($clean) !== 10) {
    header('Location: index.php');
    exit;
}

$roomCode = substr($clean, 0, 3) . '-' . substr($clean, 3, 4) . '-' . substr($clean, 7, 3);

// Ensure room file exists so direct links work immediately
$roomsDir = __DIR__ . '/data/rooms';
if (!is_dir($roomsDir)) {
    @mkdir($roomsDir, 0775, true);
}

$roomFile = $roomsDir . '/' . $roomCode . '.json';
if (!file_exists($roomFile)) {
    $fp = @fopen($roomFile, 'c+');
    if ($fp !== false) {
        if (flock($fp, LOCK_EX)) {
            $existing = stream_get_contents($fp);
            if (!is_string($existing) || trim($existing) === '') {
                $now = microtime(true);
                $initialRoom = [
                    'code' => $roomCode,
                    'createdAt' => $now,
                    'updatedAt' => $now,
                    'eventSeq' => 0,
                    'participants' => new stdClass(),
                    'signals' => new stdClass(),
                    'events' => [],
                ];
                ftruncate($fp, 0);
                rewind($fp);
                fwrite($fp, json_encode($initialRoom, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
                fflush($fp);
            }
            flock($fp, LOCK_UN);
        }
        fclose($fp);
    }
}

$isHttps = (
    (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ||
    (isset($_SERVER['SERVER_PORT']) && (int)$_SERVER['SERVER_PORT'] === 443) ||
    (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && strtolower((string)$_SERVER['HTTP_X_FORWARDED_PROTO']) === 'https')
);
$scheme = $isHttps ? 'https' : 'http';
$host = $_SERVER['HTTP_HOST'] ?? 'localhost';
$scriptDir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/room.php')), '/');
if ($scriptDir === '.' || $scriptDir === '\\') {
    $scriptDir = '';
}
$roomUrl = $scheme . '://' . $host . $scriptDir . '/room.php?code=' . rawurlencode($roomCode);

$safeCode = htmlspecialchars($roomCode, ENT_QUOTES, 'UTF-8');
$safeUrl = htmlspecialchars($roomUrl, ENT_QUOTES, 'UTF-8');
?><!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
    <meta name="theme-color" content="#0d1117">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
    <title>Meet — <?= $safeCode ?></title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="assets/css/style.css?v=<?= filemtime(__DIR__ . '/assets/css/style.css') ?>">
</head>
<body id="roomPage" data-room-code="<?= $safeCode ?>" data-room-url="<?= $safeUrl ?>">

    <!-- =====================================================================
         MODULE 02: MEETING LOBBY
         ===================================================================== -->
    <div id="lobbyView" class="lobby-page has-ambient-bg">
        <div class="ambient-bg" aria-hidden="true">
            <span class="ambient-orb orb-1"></span>
            <span class="ambient-orb orb-2"></span>
        </div>
        <header class="navbar">
            <a href="index.php" class="brand" aria-label="Google Meet Home">
                <span class="brand-logo" aria-hidden="true">
                    <svg viewBox="0 0 48 48" width="34" height="34">
                        <path fill="#00832d" d="M27.5 24l6.5-7.4v14.8z"/>
                        <path fill="#0066da" d="M6 34.5v4.5c0 1.66 1.34 3 3 3h5v-7.5H6z"/>
                        <path fill="#e94235" d="M14 6L6 14h8V6z"/>
                        <path fill="#2684fc" d="M14 14H6v20.5h8V14z"/>
                        <path fill="#00ac47" d="M40.3 11.4L34 16.6v14.8l6.3 5.2c.95.77 2.4.1 2.4-1.14V12.54c0-1.24-1.45-1.91-2.4-1.14z"/>
                        <path fill="#00ac47" d="M27.5 24v10.5H14V42h17c1.66 0 3-1.34 3-3v-7.6L27.5 24z"/>
                        <path fill="#ffba00" d="M31 6H14v8h13.5v10l6.5-7.4V9c0-1.66-1.34-3-3-3z"/>
                    </svg>
                </span>
                <span class="brand-title">Google <span>Meet</span></span>
            </a>

            <div class="navbar-right">
                <!-- Language Switcher (English / 中文 / Melayu) -->
                <div class="nav-item-wrap">
                    <button type="button" id="lobbyLangBtn" class="lang-switcher-btn" data-lang-toggle data-i18n-title="nav.language" data-i18n-aria="nav.language" title="Language" aria-label="Language" aria-haspopup="true" aria-expanded="false">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zm6.93 6h-2.95a15.65 15.65 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.92 8zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14C4.1 13.36 4 12.69 4 12s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2s.06 1.34.14 2H4.26zm.82 2h2.95c.32 1.25.78 2.45 1.38 3.56A7.987 7.987 0 0 1 5.08 16zm2.95-8H5.08a7.987 7.987 0 0 1 4.33-3.56A15.65 15.65 0 0 0 8.03 8zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96zM14.34 14H9.66c-.09-.66-.16-1.32-.16-2s.07-1.35.16-2h4.68c.09.65.16 1.32.16 2s-.07 1.34-.16 2zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56zM16.36 14c.08-.66.14-1.32.14-2s-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2h-3.38z"/></svg>
                        <span data-lang-current-label>EN</span>
                    </button>
                    <div class="dropdown-menu lang-dropdown hidden" role="menu" aria-label="Choose language">
                        <button type="button" class="dropdown-item lang-option active" data-lang-choice="en" role="menuitem">
                            <span class="lang-option-badge">EN</span>
                            <span class="lang-option-name">English</span>
                            <svg class="lang-check" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
                        </button>
                        <button type="button" class="dropdown-item lang-option" data-lang-choice="zh" role="menuitem">
                            <span class="lang-option-badge">中</span>
                            <span class="lang-option-name">中文 (简体)</span>
                            <svg class="lang-check" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
                        </button>
                        <button type="button" class="dropdown-item lang-option" data-lang-choice="ms" role="menuitem">
                            <span class="lang-option-badge">BM</span>
                            <span class="lang-option-name">Bahasa Melayu</span>
                            <svg class="lang-check" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
                        </button>
                    </div>
                </div>

                <input type="file" id="lobbyAvatarInput" accept="image/*" class="hidden">
                <span id="lobbyNavName" style="color: var(--text-secondary); font-size: 14px; margin-right: 4px;">Google User</span>
                <div class="nav-item-wrap">
                    <button type="button" id="lobbyProfileBtn" class="profile-btn" data-i18n-title="nav.switchAccount" data-i18n-aria="nav.switchAccount" title="Switch account or edit profile" aria-label="Account switcher">
                        <span id="lobbyNavAvatar" class="avatar-circle avatar-sm">G</span>
                    </button>
                    <div id="lobbyProfileDropdown" class="dropdown-menu profile-dropdown hidden">
                        <div class="profile-header">
                            <span id="lobbyDropdownAvatar" class="avatar-circle avatar-md avatar-editable" data-i18n-title="nav.changePhoto" title="Click to change profile picture">G</span>
                            <div>
                                <div id="lobbyDropdownName" class="profile-name-display">Google User</div>
                                <div class="profile-subtitle" data-i18n="nav.activeAccount">Active account in this tab</div>
                            </div>
                        </div>
                        <div class="avatar-photo-actions">
                            <button type="button" id="lobbyChangePhotoBtn" class="btn btn-outline btn-sm" data-i18n="nav.changePhoto">Change photo</button>
                            <button type="button" id="lobbyRemovePhotoBtn" class="btn btn-text btn-sm hidden" data-i18n="nav.removePhoto">Remove</button>
                        </div>
                        <div class="account-switcher" style="margin-top: 4px;">
                            <div class="account-switcher-header">
                                <span data-i18n="nav.accounts">Accounts</span>
                                <span id="lobbyAccountCountLabel">1</span>
                            </div>
                            <div id="lobbyAccountList" class="account-list"></div>
                            <button type="button" id="lobbyAddAccountBtn" class="btn btn-outline btn-sm add-account-btn">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
                                <span data-i18n="nav.addAccount">Add another account</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </header>

        <main class="lobby-main">
            <div class="lobby-container">
                <!-- Left: Camera Preview -->
                <div class="lobby-preview-card">
                    <video id="lobbyPreviewVideo" class="lobby-preview-video" autoplay muted playsinline></video>

                    <div id="lobbyCamOff" class="lobby-cam-off hidden">
                        <div id="lobbyAvatar" class="avatar-circle avatar-lg">G</div>
                        <div class="lobby-cam-off-label" data-i18n="lobby.camOff">Camera is off</div>
                    </div>

                    <div class="lobby-top-bar">
                        <div class="lobby-mic-badge">
                            <span id="lobbyMicDot" class="mic-dot"></span>
                            <span id="lobbyMicLabel" data-i18n="lobby.micOn">Microphone on</span>
                        </div>
                    </div>

                    <div class="lobby-controls">
                        <button type="button" id="lobbyMicBtn" class="lobby-ctrl-btn" title="Turn off microphone (Ctrl + D)" aria-label="Toggle microphone">
                            <svg viewBox="0 0 24 24"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.49 6-3.31 6-6.72h-1.7z"/></svg>
                        </button>
                        <button type="button" id="lobbyCamBtn" class="lobby-ctrl-btn" title="Turn off camera (Ctrl + E)" aria-label="Toggle camera">
                            <svg viewBox="0 0 24 24"><path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/></svg>
                        </button>
                        <button type="button" id="lobbyFlipCamBtn" class="lobby-ctrl-btn hidden" data-i18n-title="lobby.switchCamera" data-i18n-aria="lobby.switchCamera" title="Switch camera" aria-label="Switch front or rear camera">
                            <svg viewBox="0 0 24 24"><path d="M20 4h-3.17L15 2H9L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-5 11.5V13H9v2.5L5.5 12 9 8.5V11h6V8.5l3.5 3.5-3.5 3.5z"/></svg>
                        </button>
                        <button type="button" id="lobbySettingsBtn" class="lobby-ctrl-btn" data-i18n-title="nav.settings" data-i18n-aria="nav.settings" title="Audio and video settings" aria-label="Settings">
                            <svg viewBox="0 0 24 24"><path d="M19.14 12.94c.04-.31.06-.63.06-.94 0-.31-.02-.63-.06-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>
                        </button>
                    </div>
                </div>

                <!-- Right: Ready to Join -->
                <div class="lobby-join-panel">
                    <h1 data-i18n="lobby.readyHeading">Ready to join?</h1>
                    <button type="button" id="lobbyCopyCodeBtn" class="lobby-code-chip" data-i18n-title="lobby.copyCodeTitle" title="Click to copy meeting link" aria-label="Copy meeting code <?= $safeCode ?>">
                        <span><?= $safeCode ?></span>
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
                    </button>

                    <div class="lobby-name-field">
                        <label for="lobbyNameInput" data-i18n="lobby.displayNameLabel">Your display name</label>
                        <input type="text" id="lobbyNameInput" class="form-input" maxlength="50" data-i18n-placeholder="lobby.displayNamePlaceholder" placeholder="Enter your display name">
                    </div>

                    <p id="lobbyStatusNote" class="lobby-status-note" data-i18n="lobby.checkingMedia">Checking camera and microphone...</p>

                    <div class="lobby-action-buttons">
                        <button type="button" id="lobbyJoinBtn" class="btn btn-blue btn-pill" data-i18n="lobby.joinNow">Join now</button>
                        <button type="button" id="lobbyPresentBtn" class="btn btn-outline btn-pill">
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M21 3H3c-1.11 0-2 .89-2 2v12c0 1.1.89 2 2 2h5v2h8v-2h5c1.1 0 2-.9 2-2V5c0-1.11-.9-2-2-2zm0 14H3V5h18v12zm-9-9l-4 4h3v3h2v-3h3l-4-4z"/></svg>
                            <span data-i18n="lobby.presentNow">Present now</span>
                        </button>
                    </div>
                </div>
            </div>
        </main>
    </div>

    <!-- =====================================================================
         MODULES 03, 04, 05, 06: VIDEO CONFERENCE ROOM & DRAWERS
         ===================================================================== -->
    <div id="meetingView" class="meeting-view hidden">
        <!-- Top Status Overlays (Mobile Top Info, Recording & Screen Sharing) -->
        <div class="meeting-top-overlays">
            <div class="meeting-top-left">
                <button type="button" id="mobileTopRoomBtn" class="mobile-room-pill" title="Meeting details & copy link" aria-label="Meeting code <?= $safeCode ?>">
                    <span class="live-status-dot"></span>
                    <span class="mobile-room-code"><?= $safeCode ?></span>
                    <span id="mobileMeetingDuration" class="mobile-room-timer">00:00</span>
                </button>
                <div id="recBadge" class="rec-badge hidden" aria-live="polite">
                    <span class="rec-dot"></span>
                    <span>REC</span>
                    <span id="recTimer">00:00</span>
                </div>
            </div>

            <div id="presentingBanner" class="presenting-banner hidden">
                <span data-i18n="meeting.presentingBanner">You are presenting to everyone</span>
                <button type="button" id="stopPresentingBannerBtn" class="btn-stop-present" data-i18n="meeting.stopPresenting">Stop presenting</button>
            </div>

            <div class="meeting-top-right">
                <button type="button" id="mobileFlipCamBtn" class="top-overlay-btn hidden" data-i18n-title="lobby.switchCamera" data-i18n-aria="lobby.switchCamera" title="Switch camera" aria-label="Switch front or rear camera">
                    <svg viewBox="0 0 24 24"><path d="M20 4h-3.17L15 2H9L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-5 11.5V13H9v2.5L5.5 12 9 8.5V11h6V8.5l3.5 3.5-3.5 3.5z"/></svg>
                </button>
            </div>
        </div>

        <!-- Main Stage + Sliding Right Drawers -->
        <div class="meeting-body">
            <div class="stage-container">
                <div id="videoGrid" class="video-grid grid-1"></div>
                <div id="reactionsOverlay" class="reactions-overlay" aria-hidden="true"></div>
                <div id="captionsBar" class="captions-bar hidden" aria-live="polite"></div>
            </div>

            <div id="drawerBackdrop" class="drawer-backdrop hidden" aria-hidden="true"></div>

            <!-- Module 04: Meeting Details Drawer -->
            <aside id="drawerInfo" class="side-drawer hidden" aria-label="Meeting details">
                <div class="drawer-drag-handle" aria-hidden="true"></div>
                <div class="drawer-header">
                    <h3 data-i18n="drawer.infoTitle">Meeting details</h3>
                    <button type="button" class="icon-btn" data-close-drawer data-i18n-aria="modal.close" aria-label="Close meeting details">
                        <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                    </button>
                </div>
                <div class="drawer-content">
                    <div>
                        <div class="info-section-title" data-i18n="drawer.joiningInfo">Joining info</div>
                        <div class="info-url-box"><?= $safeUrl ?></div>
                    </div>

                    <button type="button" id="copyJoinInfoBtn" class="btn btn-outline">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
                        <span data-i18n="drawer.copyJoiningInfo">Copy joining info</span>
                    </button>

                    <div>
                        <div class="info-section-title" data-i18n="drawer.meetingCode">Meeting code</div>
                        <div class="info-code-display">
                            <span><?= $safeCode ?></span>
                        </div>
                    </div>

                    <p class="info-share-hint" data-i18n-html="drawer.shareHintHtml" data-i18n-code="<?= $safeCode ?>">
                        Share this meeting link or enter the code <strong><?= $safeCode ?></strong> on the Google Meet home page so others can join this call directly.
                    </p>
                </div>
            </aside>

            <!-- Module 05: People Drawer -->
            <aside id="drawerPeople" class="side-drawer hidden" aria-label="People in meeting">
                <div class="drawer-drag-handle" aria-hidden="true"></div>
                <div class="drawer-header">
                    <div class="drawer-title-group">
                        <h3 data-i18n="drawer.peopleTitle">People</h3>
                        <span id="peopleDrawerCount" class="drawer-count-badge">1</span>
                    </div>
                    <button type="button" class="icon-btn" data-close-drawer data-i18n-aria="modal.close" aria-label="Close people panel">
                        <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                    </button>
                </div>
                <div class="drawer-content">
                    <button type="button" id="addOthersCopyBtn" class="btn btn-outline">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
                        <span data-i18n="drawer.addOthers">Add others (Copy link)</span>
                    </button>

                    <div class="people-search-wrap">
                        <svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
                        <input type="text" id="peopleSearchInput" class="form-input people-search-input" data-i18n-placeholder="drawer.searchPeople" placeholder="Search for people" autocomplete="off">
                    </div>

                    <div class="people-section-label" data-i18n="drawer.inCall">In call</div>
                    <div id="peopleList" class="people-list"></div>
                </div>
            </aside>

            <!-- Module 06: In-Call Chat Drawer -->
            <aside id="drawerChat" class="side-drawer hidden" aria-label="In-call messages">
                <div class="drawer-drag-handle" aria-hidden="true"></div>
                <div class="drawer-header">
                    <h3 data-i18n="drawer.chatTitle">In-call messages</h3>
                    <button type="button" class="icon-btn" data-close-drawer data-i18n-aria="modal.close" aria-label="Close chat">
                        <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                    </button>
                </div>
                <div class="drawer-content">
                    <div class="chat-notice" data-i18n="drawer.chatNotice">
                        Messages can only be seen by people in the call and are not stored permanently.
                    </div>
                    <div id="chatMessages" class="chat-messages">
                        <div id="chatEmptyState" class="chat-empty-state">
                            <svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z"/></svg>
                            <div data-i18n="drawer.chatEmpty">No messages yet. Say hello to everyone in the meeting!</div>
                        </div>
                    </div>
                </div>
                <div class="chat-composer">
                    <div class="chat-quick-emojis" aria-label="Quick emoji reactions">
                        <button type="button" class="quick-emoji-btn" data-emoji="👍" data-i18n-title="react.thumbsUp" title="Thumbs up">👍</button>
                        <button type="button" class="quick-emoji-btn" data-emoji="👏" data-i18n-title="react.applause" title="Clap">👏</button>
                        <button type="button" class="quick-emoji-btn" data-emoji="❤️" data-i18n-title="react.love" title="Love">❤️</button>
                        <button type="button" class="quick-emoji-btn" data-emoji="🎉" data-i18n-title="react.celebrate" title="Celebrate">🎉</button>
                        <button type="button" class="quick-emoji-btn" data-emoji="😂" data-i18n-title="react.laugh" title="Laugh">😂</button>
                        <button type="button" class="quick-emoji-btn" data-emoji="👋" title="Wave">👋</button>
                    </div>
                    <form id="chatForm" class="chat-input-row">
                        <input type="text" id="chatInput" class="chat-input" data-i18n-placeholder="drawer.chatPlaceholder" placeholder="Send a message to everyone" maxlength="1000" autocomplete="off">
                        <button type="submit" id="chatSendBtn" class="chat-send-btn" data-i18n-title="drawer.sendMessage" data-i18n-aria="drawer.sendMessage" title="Send message" aria-label="Send message" disabled>
                            <svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
                        </button>
                    </form>
                </div>
            </aside>
        </div>

        <!-- Bottom Meeting Control Bar (Responsive PC / Tablet / Phone Floating Glass Dock) -->
        <footer class="control-bar">
            <div class="control-bar-left">
                <div class="control-info-pill">
                    <span class="live-status-dot"></span>
                    <span id="meetingClock"></span>
                    <span class="control-divider">•</span>
                    <span id="meetingDuration" class="meeting-duration" title="Meeting duration">00:00</span>
                    <span class="control-divider">|</span>
                    <button type="button" id="copyControlCodeBtn" class="control-room-code-btn" data-i18n-title="lobby.copyCodeTitle" title="Click to copy meeting link">
                        <span class="control-room-code"><?= $safeCode ?></span>
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
                    </button>
                </div>
            </div>

            <div class="control-bar-center">
                <!-- 1. Microphone -->
                <button type="button" id="ctrlMicBtn" class="ctrl-btn" title="Turn off microphone (Ctrl + D)" aria-label="Toggle microphone">
                    <svg viewBox="0 0 24 24"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.49 6-3.31 6-6.72h-1.7z"/></svg>
                </button>

                <!-- 2. Camera -->
                <button type="button" id="ctrlCamBtn" class="ctrl-btn" title="Turn off camera (Ctrl + E)" aria-label="Toggle camera">
                    <svg viewBox="0 0 24 24"><path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/></svg>
                </button>

                <!-- Secondary Controls (inline on PC/Tablet via display:contents; glass action tray on Phone) -->
                <div id="ctrlOverflowGroup" class="ctrl-overflow-group">
                    <div class="overflow-sheet-header">
                        <span data-i18n="ctrl.moreHeader">More controls</span>
                        <button type="button" id="closeOverflowBtn" class="icon-btn" data-i18n-aria="modal.close" aria-label="Close more controls">
                            <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                        </button>
                    </div>
                    <div class="overflow-sheet-grid">
                        <!-- 3. Live Captions -->
                        <button type="button" id="ctrlCaptionsBtn" class="ctrl-btn" title="Turn on captions (C)" aria-label="Toggle live captions">
                            <svg viewBox="0 0 24 24"><path d="M19 4H5c-1.11 0-2 .9-2 2v12c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-8 7H9.5v-.5h-2v3h2V13H11v1c0 .55-.45 1-1 1H7c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1zm7 0h-1.5v-.5h-2v3h2V13H18v1c0 .55-.45 1-1 1h-3c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1z"/></svg>
                            <span class="ctrl-label" data-i18n="ctrl.captionsLabel">Captions</span>
                        </button>

                        <!-- 4. Emoji Reactions -->
                        <button type="button" id="ctrlReactionsBtn" class="ctrl-btn" data-i18n-title="ctrl.reactTitle" title="Send a reaction" aria-label="Emoji reactions">
                            <svg viewBox="0 0 24 24"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/></svg>
                            <span class="ctrl-label" data-i18n="ctrl.reactLabel">React</span>
                        </button>

                        <!-- 5. Screen Sharing -->
                        <button type="button" id="ctrlScreenBtn" class="ctrl-btn" title="Present now" aria-label="Share screen">
                            <svg viewBox="0 0 24 24"><path d="M21 3H3c-1.11 0-2 .89-2 2v12c0 1.1.89 2 2 2h5v2h8v-2h5c1.1 0 2-.9 2-2V5c0-1.11-.9-2-2-2zm0 14H3V5h18v12zm-9-9l-4 4h3v3h2v-3h3l-4-4z"/></svg>
                            <span class="ctrl-label" data-i18n="ctrl.presentLabel">Present</span>
                        </button>

                        <!-- 6. Raise Hand -->
                        <button type="button" id="ctrlHandBtn" class="ctrl-btn" title="Raise hand" aria-label="Raise hand">
                            <svg viewBox="0 0 24 24"><path d="M21 7c0-1.38-1.12-2.5-2.5-2.5-.17 0-.34.02-.5.05V4c0-1.38-1.12-2.5-2.5-2.5-.23 0-.46.03-.67.09C14.46.66 13.56 0 12.5 0c-1.23 0-2.25.89-2.46 2.06-.18-.04-.35-.06-.54-.06C8.12 2 7 3.12 7 4.5v5.89c-.34-.31-.76-.54-1.22-.66L5.01 9.52c-.83-.23-1.7.09-2.19.83-.38.57-.39 1.32-.04 1.91l2.74 4.71C6.83 19.22 9.24 20.6 11.86 20.6h2.64c3.59 0 6.5-2.91 6.5-6.5V7zm-2 7.1c0 2.48-2.02 4.5-4.5 4.5h-2.64c-1.91 0-3.67-1.01-4.63-2.65l-2.69-4.63.68.18c.83.23 1.48.88 1.71 1.71l.07.29H9V4.5c0-.28.22-.5.5-.5s.5.22.5.5V11h2V2.5c0-.28.22-.5.5-.5s.5.22.5.5V11h2V4c0-.28.22-.5.5-.5s.5.22.5.5v7h2V7c0-.28.22-.5.5-.5s.5.22.5.5v7.1z"/></svg>
                            <span class="ctrl-label" data-i18n="ctrl.handLabel">Hand</span>
                        </button>

                        <!-- 7. Meeting Recording -->
                        <button type="button" id="ctrlRecordBtn" class="ctrl-btn" title="Record meeting" aria-label="Record meeting">
                            <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm0-12a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/></svg>
                            <span class="ctrl-label" data-i18n="ctrl.recordLabel">Record</span>
                        </button>

                        <!-- 8. Settings -->
                        <button type="button" id="ctrlSettingsBtn" class="ctrl-btn" data-i18n-title="ctrl.settingsTitle" title="Settings" aria-label="Meeting settings">
                            <svg viewBox="0 0 24 24"><path d="M19.14 12.94c.04-.31.06-.63.06-.94 0-.31-.02-.63-.06-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>
                            <span class="ctrl-label" data-i18n="ctrl.settingsLabel">Settings</span>
                        </button>
                    </div>
                </div>

                <!-- Mobile More Button (shown only on phones/compact screens) -->
                <button type="button" id="ctrlMoreBtn" class="ctrl-btn ctrl-more-btn" data-i18n-title="ctrl.moreTitle" data-i18n-aria="ctrl.moreTitle" title="More options" aria-label="More meeting controls" aria-expanded="false">
                    <svg viewBox="0 0 24 24"><path d="M6 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm12 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-6 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>
                    <span id="ctrlMoreDot" class="more-active-dot hidden"></span>
                </button>

                <!-- 9. Leave Meeting -->
                <button type="button" id="ctrlLeaveBtn" class="ctrl-btn btn-leave" data-i18n-title="ctrl.leaveTitle" data-i18n-aria="ctrl.leaveTitle" title="Leave call" aria-label="Leave meeting">
                    <svg viewBox="0 0 24 24"><path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08c-.18-.17-.29-.42-.29-.7 0-.28.11-.53.29-.71C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67c.18.18.29.43.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28-.79-.74-1.69-1.36-2.67-1.85-.33-.16-.56-.5-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z"/></svg>
                </button>
            </div>

            <!-- Floating Reaction Picker Popup (centered above control bar on all devices) -->
            <div id="reactionPopup" class="reaction-popup hidden" role="menu" aria-label="Choose a reaction">
                <button type="button" class="reaction-choice-btn" data-emoji="❤️" data-label="Love" data-i18n-title="react.love" title="Love">❤️</button>
                <button type="button" class="reaction-choice-btn" data-emoji="👍" data-label="Thumbs up" data-i18n-title="react.thumbsUp" title="Thumbs up">👍</button>
                <button type="button" class="reaction-choice-btn" data-emoji="🎉" data-label="Celebrate" data-i18n-title="react.celebrate" title="Celebrate">🎉</button>
                <button type="button" class="reaction-choice-btn" data-emoji="👏" data-label="Applause" data-i18n-title="react.applause" title="Applause">👏</button>
                <button type="button" class="reaction-choice-btn" data-emoji="😂" data-label="Laugh" data-i18n-title="react.laugh" title="Laugh">😂</button>
                <button type="button" class="reaction-choice-btn" data-emoji="😮" data-label="Surprised" data-i18n-title="react.surprised" title="Surprised">😮</button>
                <button type="button" class="reaction-choice-btn" data-emoji="😢" data-label="Sad" data-i18n-title="react.sad" title="Sad">😢</button>
                <button type="button" class="reaction-choice-btn" data-emoji="🤔" data-label="Thinking" data-i18n-title="react.thinking" title="Thinking">🤔</button>
                <button type="button" class="reaction-choice-btn" data-emoji="👎" data-label="Thumbs down" data-i18n-title="react.thumbsDown" title="Thumbs down">👎</button>
            </div>

            <div class="control-bar-right">
                <button type="button" id="toggleInfoDrawerBtn" class="icon-btn drawer-toggle-btn drawer-info-btn" data-i18n-title="ctrl.infoTitle" data-i18n-aria="ctrl.infoTitle" title="Meeting details" aria-label="Meeting details">
                    <svg viewBox="0 0 24 24"><path d="M11 7h2v2h-2zm0 4h2v6h-2zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/></svg>
                </button>

                <button type="button" id="togglePeopleDrawerBtn" class="icon-btn drawer-toggle-btn" data-i18n-title="ctrl.peopleTitle" data-i18n-aria="ctrl.peopleTitle" title="Show everyone" aria-label="Participants">
                    <svg viewBox="0 0 24 24"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>
                    <span id="peopleCountBadge" class="badge-count">1</span>
                </button>

                <button type="button" id="toggleChatDrawerBtn" class="icon-btn drawer-toggle-btn" data-i18n-title="ctrl.chatTitle" data-i18n-aria="ctrl.chatTitle" title="Chat with everyone" aria-label="In-call messages">
                    <svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 12H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z"/></svg>
                    <span id="chatUnreadBadge" class="badge-count unread hidden">0</span>
                </button>
            </div>
        </footer>
    </div>

    <!-- =====================================================================
         MODULE 07: MEETING EXIT SCREEN
         ===================================================================== -->
    <div id="exitView" class="exit-view has-ambient-bg hidden">
        <div class="ambient-bg" aria-hidden="true">
            <span class="ambient-orb orb-1"></span>
            <span class="ambient-orb orb-3"></span>
        </div>
        <div class="exit-countdown-pill">
            <span class="exit-countdown-ring-wrap">
                <svg class="exit-countdown-svg" viewBox="0 0 36 36" aria-hidden="true">
                    <circle class="ring-bg" cx="18" cy="18" r="15.5"></circle>
                    <circle id="exitCountdownRing" class="ring-fg" cx="18" cy="18" r="15.5"></circle>
                </svg>
                <span id="exitCountdownNum" class="exit-countdown-circle">60</span>
            </span>
            <span id="exitCountdownText">Returning to home screen in 60s</span>
        </div>

        <div class="exit-content">
            <h1 class="exit-heading" data-i18n="exit.heading">You left the meeting</h1>

            <div class="exit-actions">
                <button type="button" id="exitRejoinBtn" class="btn btn-outline btn-pill" data-i18n="exit.rejoin">Rejoin</button>
                <button type="button" id="exitHomeBtn" class="btn btn-blue btn-pill" data-i18n="exit.returnHome">Return to home screen</button>
            </div>

            <div class="feedback-card">
                <h3 data-i18n="exit.feedbackHeading">How was the audio and video quality?</h3>
                <div id="feedbackRatingWrap" style="width: 100%; display: flex; flex-direction: column; align-items: center; gap: 10px;">
                    <div class="star-rating" role="radiogroup" aria-label="Meeting quality rating">
                        <button type="button" class="star-btn" data-rating="1" data-i18n-title="exit.veryPoor" title="Very Poor" aria-label="1 star">
                            <svg viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                        </button>
                        <button type="button" class="star-btn" data-rating="2" data-i18n-title="exit.poor" title="Poor" aria-label="2 stars">
                            <svg viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                        </button>
                        <button type="button" class="star-btn" data-rating="3" data-i18n-title="exit.average" title="Average" aria-label="3 stars">
                            <svg viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                        </button>
                        <button type="button" class="star-btn" data-rating="4" data-i18n-title="exit.good" title="Good" aria-label="4 stars">
                            <svg viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                        </button>
                        <button type="button" class="star-btn" data-rating="5" data-i18n-title="exit.excellent" title="Excellent" aria-label="5 stars">
                            <svg viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                        </button>
                    </div>
                    <div class="star-labels-row">
                        <span data-i18n="exit.veryPoor">Very Poor</span>
                        <span data-i18n="exit.excellent">Excellent</span>
                    </div>
                    <div id="starActiveLabel" class="star-active-label"></div>
                </div>

                <div id="feedbackThanksWrap" class="feedback-thanks hidden">
                    <svg viewBox="0 0 24 24" width="34" height="34" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
                    <span data-i18n="exit.thanks">Thank you for your feedback!</span>
                </div>
            </div>
        </div>
    </div>

    <!-- Shared Settings Modal (Lobby & Active Meeting) -->
    <div id="settingsModal" class="modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="settingsModalTitle">
        <div class="modal-card settings-modal-card">
            <div class="modal-header">
                <h3 id="settingsModalTitle" data-i18n="settings.title">Settings</h3>
                <button type="button" id="settingsCloseBtn" class="icon-btn" data-i18n-aria="modal.close" aria-label="Close settings">
                    <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                </button>
            </div>
            <div class="settings-layout">
                <aside class="settings-sidebar" role="tablist">
                    <button type="button" class="settings-tab-btn active" data-settings-tab="audio" role="tab">
                        <svg viewBox="0 0 24 24"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.49 6-3.31 6-6.72h-1.7z"/></svg>
                        <span data-i18n="settings.audio">Audio</span>
                    </button>
                    <button type="button" class="settings-tab-btn" data-settings-tab="video" role="tab">
                        <svg viewBox="0 0 24 24"><path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/></svg>
                        <span data-i18n="settings.video">Video</span>
                    </button>
                    <button type="button" class="settings-tab-btn" data-settings-tab="general" role="tab">
                        <svg viewBox="0 0 24 24"><path d="M19.14 12.94c.04-.31.06-.63.06-.94 0-.31-.02-.63-.06-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>
                        <span data-i18n="settings.general">General</span>
                    </button>
                </aside>

                <div class="settings-content">
                    <!-- Audio Tab -->
                    <div class="settings-panel active" data-settings-panel="audio">
                        <div class="settings-field">
                            <label for="settingsMicSelect" data-i18n="settings.microphone">Microphone</label>
                            <select id="settingsMicSelect" class="form-select"></select>
                            <div class="audio-meter-row">
                                <div class="audio-meter-track">
                                    <div id="settingsMicMeterFill" class="audio-meter-fill"></div>
                                </div>
                                <span id="settingsMicMeterStatus" class="audio-meter-status" data-i18n="settings.checkingMic">Checking mic...</span>
                            </div>
                        </div>

                        <div class="settings-field">
                            <label for="settingsSpeakerSelect" data-i18n="settings.speakers">Speakers</label>
                            <div class="speaker-test-row">
                                <select id="settingsSpeakerSelect" class="form-select"></select>
                                <button type="button" id="settingsTestSpeakerBtn" class="btn btn-outline" data-i18n="settings.test">Test</button>
                            </div>
                        </div>
                    </div>

                    <!-- Video Tab -->
                    <div class="settings-panel" data-settings-panel="video">
                        <div class="settings-field">
                            <label for="settingsCamSelect" data-i18n="settings.camera">Camera</label>
                            <select id="settingsCamSelect" class="form-select"></select>
                        </div>
                        <div class="settings-video-preview-wrap">
                            <video id="settingsVideoPreview" class="settings-video-preview" autoplay muted playsinline></video>
                            <div id="settingsVideoPlaceholder" class="settings-video-placeholder" data-i18n="settings.startingCam">
                                Starting camera preview...
                            </div>
                        </div>
                    </div>

                    <!-- General Tab -->
                    <div class="settings-panel" data-settings-panel="general">
                        <div class="settings-field">
                            <label data-i18n="settings.languageLabel">Display language</label>
                            <div class="lang-segmented" role="group" aria-label="Language selection">
                                <button type="button" class="lang-seg-btn active" data-lang-choice="en">English</button>
                                <button type="button" class="lang-seg-btn" data-lang-choice="zh">中文</button>
                                <button type="button" class="lang-seg-btn" data-lang-choice="ms">Melayu</button>
                            </div>
                        </div>
                        <div class="settings-field">
                            <label data-i18n="settings.shortcutsTitle">Keyboard shortcuts</label>
                            <div class="shortcuts-list">
                                <div class="shortcut-row">
                                    <span data-i18n="settings.shortcutMic">Turn microphone on / off</span>
                                    <span class="shortcut-keys"><kbd>Ctrl</kbd> + <kbd>D</kbd></span>
                                </div>
                                <div class="shortcut-row">
                                    <span data-i18n="settings.shortcutCam">Turn camera on / off</span>
                                    <span class="shortcut-keys"><kbd>Ctrl</kbd> + <kbd>E</kbd></span>
                                </div>
                                <div class="shortcut-row">
                                    <span data-i18n="settings.shortcutCaptions">Toggle live captions</span>
                                    <span class="shortcut-keys"><kbd>C</kbd></span>
                                </div>
                                <div class="shortcut-row">
                                    <span data-i18n="settings.shortcutModal">Close active modal</span>
                                    <span class="shortcut-keys"><kbd>Esc</kbd></span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <div id="toastContainer" class="toast-container" aria-live="polite"></div>

    <script src="assets/js/i18n.js?v=<?= filemtime(__DIR__ . '/assets/js/i18n.js') ?>"></script>
    <script src="assets/js/settings.js?v=<?= filemtime(__DIR__ . '/assets/js/settings.js') ?>"></script>
    <script src="assets/js/signaling.js?v=<?= filemtime(__DIR__ . '/assets/js/signaling.js') ?>"></script>
    <script src="assets/js/webrtc.js?v=<?= filemtime(__DIR__ . '/assets/js/webrtc.js') ?>"></script>
    <script src="assets/js/app.js?v=<?= filemtime(__DIR__ . '/assets/js/app.js') ?>"></script>
</body>
</html>
