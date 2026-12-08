<?php
declare(strict_types=1);
?><!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
    <meta name="theme-color" content="#0d1117">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
    <title>Google Meet — Video calls and meetings for everyone</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="assets/css/style.css?v=<?= filemtime(__DIR__ . '/assets/css/style.css') ?>">
</head>
<body id="homePage" class="has-ambient-bg">
    <!-- Ambient Aurora Background -->
    <div class="ambient-bg" aria-hidden="true">
        <span class="ambient-orb orb-1"></span>
        <span class="ambient-orb orb-2"></span>
        <span class="ambient-orb orb-3"></span>
    </div>
    <!-- Module 01: Navigation Bar -->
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
            <div id="navDateTime" class="nav-datetime" aria-live="polite"></div>

            <!-- Language Switcher (English / 中文 / Melayu) -->
            <div class="nav-item-wrap">
                <button type="button" id="homeLangBtn" class="lang-switcher-btn" data-lang-toggle data-i18n-title="nav.language" data-i18n-aria="nav.language" title="Language" aria-label="Language" aria-haspopup="true" aria-expanded="false">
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

            <!-- Help & Support Menu -->
            <div class="nav-item-wrap">
                <button type="button" id="helpBtn" class="icon-btn" data-i18n-title="nav.support" data-i18n-aria="nav.support" title="Support" aria-label="Help and support" aria-haspopup="true">
                    <svg viewBox="0 0 24 24"><path d="M11 18h2v-2h-2v2zm1-16C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-2.21 0-4 1.79-4 4h2c0-1.1.9-2 2-2s2 .9 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5 0-2.21-1.79-4-4-4z"/></svg>
                </button>
                <div id="helpDropdown" class="dropdown-menu hidden" role="menu">
                    <button type="button" id="helpShortcutsBtn" class="dropdown-item" role="menuitem">
                        <svg viewBox="0 0 24 24"><path d="M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z"/></svg>
                        <span data-i18n="nav.shortcuts">Keyboard shortcuts</span>
                    </button>
                    <button type="button" id="helpFeedbackBtn" class="dropdown-item" role="menuitem">
                        <svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-7 12h-2v-2h2v2zm0-4h-2V6h2v4z"/></svg>
                        <span data-i18n="nav.feedback">Report feedback</span>
                    </button>
                </div>
            </div>

            <!-- Settings Button -->
            <button type="button" id="settingsBtn" class="icon-btn" data-i18n-title="nav.settings" data-i18n-aria="nav.settings" title="Settings" aria-label="Settings">
                <svg viewBox="0 0 24 24"><path d="M19.14 12.94c.04-.31.06-.63.06-.94 0-.31-.02-.63-.06-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>
            </button>

            <!-- User Profile Dropdown -->
            <div class="nav-item-wrap">
                <button type="button" id="profileBtn" class="profile-btn" data-i18n-title="nav.profile" data-i18n-aria="nav.profile" title="User profile" aria-label="User profile">
                    <span id="navAvatar" class="avatar-circle avatar-sm">G</span>
                </button>
                <div id="profileDropdown" class="dropdown-menu profile-dropdown hidden">
                    <div class="profile-header">
                        <span id="dropdownAvatar" class="avatar-circle avatar-md avatar-editable" data-i18n-title="nav.changePhoto" title="Click to change profile picture">G</span>
                        <div>
                            <div id="dropdownName" class="profile-name-display">Google User</div>
                            <div class="profile-subtitle" data-i18n="nav.activeAccount">Active account in this tab</div>
                        </div>
                    </div>
                    <div class="avatar-photo-actions">
                        <input type="file" id="profileAvatarInput" accept="image/*" class="hidden">
                        <button type="button" id="changePhotoBtn" class="btn btn-outline btn-sm" data-i18n="nav.changePhoto">Change photo</button>
                        <button type="button" id="removePhotoBtn" class="btn btn-text btn-sm hidden" data-i18n="nav.removePhoto">Remove</button>
                    </div>
                    <div class="profile-form-group">
                        <label for="profileNameInput" data-i18n="nav.displayName">Display name</label>
                        <input type="text" id="profileNameInput" class="form-input" maxlength="50" data-i18n-placeholder="nav.enterNamePlaceholder" placeholder="Enter your name">
                        <button type="button" id="saveNameBtn" class="btn btn-primary" data-i18n="nav.saveName">Save Name</button>
                    </div>
                    <div class="account-switcher">
                        <div class="account-switcher-header">
                            <span data-i18n="nav.accounts">Accounts</span>
                            <span id="accountCountLabel">1</span>
                        </div>
                        <div id="accountList" class="account-list"></div>
                        <button type="button" id="addAccountBtn" class="btn btn-outline btn-sm add-account-btn">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
                            <span data-i18n="nav.addAccount">Add another account</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </header>

    <!-- Main Hero Section & Promotional Carousel -->
    <main class="home-main">
        <div class="home-container">
            <section class="hero-section">
                <div class="hero-badge">
                    <span class="hero-badge-dot"></span>
                    <span data-i18n="home.badge">HD Peer-to-Peer • PC, Tablet &amp; Phone</span>
                </div>
                <h1 class="hero-heading" data-i18n-html="home.headingHtml">Video calls and meetings <span class="text-gradient">for everyone</span></h1>
                <p class="hero-subtitle" data-i18n="home.subtitle">
                    Connect, collaborate, and celebrate from anywhere with crystal-clear real-time video meetings on any device.
                </p>

                <div class="hero-actions">
                    <!-- New Meeting Dropdown -->
                    <div class="new-meeting-wrap">
                        <button type="button" id="newMeetingBtn" class="btn btn-blue new-meeting-btn">
                            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4zM14 13h-3v3H9v-3H6v-2h3V8h2v3h3v2z"/></svg>
                            <span data-i18n="home.newMeeting">New meeting</span>
                        </button>
                        <div id="newMeetingDropdown" class="dropdown-menu align-left hidden" role="menu">
                            <button type="button" id="createLaterBtn" class="dropdown-item" role="menuitem">
                                <svg viewBox="0 0 24 24"><path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z"/></svg>
                                <span data-i18n="home.createLater">Create a meeting for later</span>
                            </button>
                            <button type="button" id="startInstantBtn" class="dropdown-item" role="menuitem">
                                <svg viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
                                <span data-i18n="home.startInstant">Start an instant meeting</span>
                            </button>
                        </div>
                    </div>

                    <!-- Join Meeting Form -->
                    <form id="joinMeetingForm" class="join-form" novalidate>
                        <div class="code-input-wrap">
                            <svg class="code-input-icon" viewBox="0 0 24 24"><path d="M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z"/></svg>
                            <input
                                type="text"
                                id="meetingCodeInput"
                                class="code-input"
                                data-i18n-placeholder="home.codePlaceholder"
                                placeholder="Enter a code or link"
                                autocomplete="off"
                                aria-label="Meeting code or link"
                            >
                        </div>
                        <button type="submit" id="joinMeetingBtn" class="btn btn-text join-submit-btn" data-i18n="home.join" disabled>Join</button>
                    </form>
                </div>

                <div id="joinError" class="join-error" role="alert"></div>

                <div class="hero-divider"></div>
                <p class="hero-footer-note" data-i18n-html="home.footerNoteHtml">
                    Enter a meeting code formatted as <strong>xxx-xxxx-xxx</strong> or paste a meeting URL to join immediately.
                </p>

                <div class="hero-features" aria-label="Key capabilities">
                    <div class="hero-feature-pill">
                        <svg viewBox="0 0 24 24"><path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/></svg>
                        <span data-i18n="home.featWebrtc">HD WebRTC</span>
                    </div>
                    <div class="hero-feature-pill">
                        <svg viewBox="0 0 24 24"><path d="M19 4H5c-1.11 0-2 .9-2 2v12c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-8 7H9.5v-.5h-2v3h2V13H11v1c0 .55-.45 1-1 1H7c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1zm7 0h-1.5v-.5h-2v3h2V13H18v1c0 .55-.45 1-1 1h-3c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1z"/></svg>
                        <span data-i18n="home.featCaptions">Live Captions</span>
                    </div>
                    <div class="hero-feature-pill">
                        <svg viewBox="0 0 24 24"><path d="M4 6h18V4H4c-1.1 0-2 .9-2 2v11H0v3h14v-3H4V6zm19 2h-6c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h6c.55 0 1-.45 1-1V9c0-.55-.45-1-1-1zm-1 9h-4v-7h4v7z"/></svg>
                        <span data-i18n="home.featDevices">PC, Tablet &amp; Phone</span>
                    </div>
                </div>
            </section>

            <!-- Promotional Carousel -->
            <section id="homeCarousel" class="carousel-section" aria-label="Meet highlights">
                <div class="carousel-card">
                <div class="carousel-stage">
                    <button type="button" id="carouselPrevBtn" class="carousel-nav-btn" aria-label="Previous slide">
                        <svg viewBox="0 0 24 24"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>
                    </button>

                    <div class="carousel-viewport">
                        <div id="carouselTrack" class="carousel-track">
                            <!-- Slide 1 -->
                            <div class="carousel-slide">
                                <div class="carousel-illustration">
                                    <svg viewBox="0 0 200 200" width="190" height="190" aria-hidden="true">
                                        <circle cx="100" cy="100" r="80" fill="rgba(138,180,248,0.12)"/>
                                        <rect x="42" y="56" width="116" height="78" rx="12" fill="#202124" stroke="#8ab4f8" stroke-width="3"/>
                                        <circle cx="80" cy="92" r="14" fill="#8ab4f8"/>
                                        <path d="M60 124c0-11 9-18 20-18s20 7 20 18" fill="#8ab4f8"/>
                                        <rect x="110" y="78" width="34" height="28" rx="6" fill="#34a853"/>
                                        <circle cx="127" cy="92" r="6" fill="#ffffff"/>
                                        <rect x="66" y="144" width="68" height="10" rx="5" fill="#3c4043"/>
                                    </svg>
                                </div>
                                <h2 data-i18n="carousel.slide1Title">Get a link you can share</h2>
                                <p data-i18n-html="carousel.slide1DescHtml">Click <strong>New meeting</strong> to get a link you can send to people you want to meet with.</p>
                            </div>

                            <!-- Slide 2 -->
                            <div class="carousel-slide">
                                <div class="carousel-illustration">
                                    <svg viewBox="0 0 200 200" width="190" height="190" aria-hidden="true">
                                        <circle cx="100" cy="100" r="80" fill="rgba(52,168,83,0.12)"/>
                                        <rect x="48" y="48" width="104" height="104" rx="14" fill="#202124" stroke="#34a853" stroke-width="3"/>
                                        <rect x="48" y="48" width="104" height="28" rx="14" fill="#34a853"/>
                                        <circle cx="76" cy="98" r="8" fill="#8ab4f8"/>
                                        <circle cx="100" cy="98" r="8" fill="#fbbc04"/>
                                        <circle cx="124" cy="98" r="8" fill="#ea4335"/>
                                        <rect x="68" y="120" width="64" height="10" rx="5" fill="#5f6368"/>
                                    </svg>
                                </div>
                                <h2 data-i18n="carousel.slide2Title">Plan ahead</h2>
                                <p data-i18n="carousel.slide2Desc">Create a meeting for later, copy the joining link, and invite anyone with a browser.</p>
                            </div>

                            <!-- Slide 3 -->
                            <div class="carousel-slide">
                                <div class="carousel-illustration">
                                    <svg viewBox="0 0 200 200" width="190" height="190" aria-hidden="true">
                                        <circle cx="100" cy="100" r="80" fill="rgba(251,188,4,0.12)"/>
                                        <path d="M100 42l52 20v36c0 32-22 54-52 64-30-10-52-32-52-64V62l52-20z" fill="#202124" stroke="#fbbc04" stroke-width="3"/>
                                        <path d="M84 102l11 11 23-25" fill="none" stroke="#34a853" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
                                    </svg>
                                </div>
                                <h2 data-i18n="carousel.slide3Title">Your meeting is safe</h2>
                                <p data-i18n="carousel.slide3Desc">Direct peer-to-peer WebRTC media connections with live captions, screen sharing, and chat.</p>
                            </div>
                        </div>
                    </div>

                    <button type="button" id="carouselNextBtn" class="carousel-nav-btn" aria-label="Next slide">
                        <svg viewBox="0 0 24 24"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>
                    </button>
                </div>

                <div class="carousel-dots" role="tablist" aria-label="Carousel slides">
                    <button type="button" class="carousel-dot active" aria-label="Slide 1"></button>
                    <button type="button" class="carousel-dot" aria-label="Slide 2"></button>
                    <button type="button" class="carousel-dot" aria-label="Slide 3"></button>
                </div>
                <div class="carousel-swipe-hint" data-i18n="carousel.swipeHint" aria-hidden="true">Swipe to explore</div>
                </div>
            </section>
        </div>
    </main>

    <!-- Create Meeting for Later Modal -->
    <div id="meetingLinkModal" class="modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="linkModalTitle">
        <div class="modal-card">
            <div class="modal-header">
                <h3 id="linkModalTitle" data-i18n="modal.linkTitle">Here's your joining info</h3>
                <button type="button" id="linkModalCloseBtn" class="icon-btn" data-i18n-aria="modal.close" aria-label="Close">
                    <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                </button>
            </div>
            <div class="modal-body">
                <p style="color: var(--text-secondary); font-size: 14px;" data-i18n="modal.linkDesc">
                    Send this to people you want to meet with. Be sure to save it so you can use it later, too.
                </p>
                <div class="link-copy-box">
                    <span id="generatedLinkText" class="link-copy-text"></span>
                    <button type="button" id="copyGeneratedLinkBtn" class="icon-btn" data-i18n-title="modal.copyLink" data-i18n-aria="modal.copyLink" title="Copy meeting link" aria-label="Copy meeting link">
                        <svg viewBox="0 0 24 24"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
                    </button>
                </div>
            </div>
            <div class="modal-footer">
                <a id="openGeneratedLinkBtn" href="#" class="btn btn-text" data-i18n="modal.openMeeting">Open meeting</a>
                <button type="button" id="linkModalDoneBtn" class="btn btn-primary" data-i18n="modal.close">Close</button>
            </div>
        </div>
    </div>

    <!-- Report Feedback Modal -->
    <div id="feedbackModal" class="modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="feedbackModalTitle">
        <div class="modal-card">
            <div class="modal-header">
                <h3 id="feedbackModalTitle" data-i18n="modal.feedbackTitle">Report feedback</h3>
                <button type="button" id="feedbackCloseBtn" class="icon-btn" data-i18n-aria="modal.close" aria-label="Close">
                    <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                </button>
            </div>
            <form id="feedbackForm">
                <div class="modal-body">
                    <p style="color: var(--text-secondary); margin-bottom: 12px;" data-i18n="modal.feedbackDesc">
                        Share suggestions or describe an issue you encountered with Google Meet.
                    </p>
                    <textarea id="feedbackText" class="form-textarea" data-i18n-placeholder="modal.feedbackPlaceholder" placeholder="Describe your feedback..." maxlength="1000"></textarea>
                </div>
                <div class="modal-footer">
                    <button type="button" id="feedbackCancelBtn" class="btn btn-text" data-i18n="modal.cancel">Cancel</button>
                    <button type="submit" class="btn btn-primary" data-i18n="modal.sendFeedback">Send feedback</button>
                </div>
            </form>
        </div>
    </div>

    <!-- Shared Settings Modal (Audio, Video, General) -->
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
    <script src="assets/js/app.js?v=<?= filemtime(__DIR__ . '/assets/js/app.js') ?>"></script>
</body>
</html>
