/**
 * Google Meet - Multi-Language i18n Controller (assets/js/i18n.js)
 * Supports English (en), Chinese (zh), and Bahasa Melayu (ms).
 */
(function () {
    'use strict';

    const STORAGE_LANG_KEY = 'gm_language';
    const SUPPORTED_LANGS = ['en', 'zh', 'ms'];

    const LANG_META = {
        en: { code: 'en', short: 'EN', label: 'English', locale: 'en-US', speechLang: 'en-US' },
        zh: { code: 'zh', short: '中文', label: '中文 (简体)', locale: 'zh-CN', speechLang: 'zh-CN' },
        ms: { code: 'ms', short: 'BM', label: 'Bahasa Melayu', locale: 'ms-MY', speechLang: 'ms-MY' },
    };

    const TRANSLATIONS = {
        en: {
            // Page titles
            'page.homeTitle': 'Google Meet — Video calls and meetings for everyone',
            'page.roomTitle': 'Meet — {code}',

            // Navbar & Language
            'nav.support': 'Support',
            'nav.settings': 'Settings',
            'nav.language': 'Language',
            'nav.profile': 'User profile',
            'nav.switchAccount': 'Switch account or edit profile',
            'nav.shortcuts': 'Keyboard shortcuts',
            'nav.feedback': 'Report feedback',
            'nav.activeAccount': 'Active account in this tab',
            'nav.changePhoto': 'Change photo',
            'nav.removePhoto': 'Remove',
            'nav.displayName': 'Display name',
            'nav.enterNamePlaceholder': 'Enter your name',
            'nav.saveName': 'Save Name',
            'nav.accounts': 'Accounts',
            'nav.addAccount': 'Add another account',
            'nav.activeBadge': 'Active',
            'nav.removeAccount': 'Remove {name}',

            // Home Hero
            'home.badge': 'HD Peer-to-Peer • PC, Tablet & Phone',
            'home.headingHtml': 'Video calls and meetings <span class="text-gradient">for everyone</span>',
            'home.subtitle': 'Connect, collaborate, and celebrate from anywhere with crystal-clear real-time video meetings on any device.',
            'home.newMeeting': 'New meeting',
            'home.createLater': 'Create a meeting for later',
            'home.startInstant': 'Start an instant meeting',
            'home.codePlaceholder': 'Enter a code or link',
            'home.join': 'Join',
            'home.footerNoteHtml': 'Enter a meeting code formatted as <strong>xxx-xxxx-xxx</strong> or paste a meeting URL to join immediately.',
            'home.featWebrtc': 'HD WebRTC',
            'home.featCaptions': 'Live Captions',
            'home.featDevices': 'PC, Tablet & Phone',
            'home.invalidCode': 'Invalid meeting code. Use xxx-xxxx-xxx format.',
            'home.validateError': 'Unable to validate meeting right now.',

            // Home Carousel
            'carousel.slide1Title': 'Get a link you can share',
            'carousel.slide1DescHtml': 'Click <strong>New meeting</strong> to get a link you can send to people you want to meet with.',
            'carousel.slide2Title': 'Plan ahead',
            'carousel.slide2Desc': 'Create a meeting for later, copy the joining link, and invite anyone with a browser.',
            'carousel.slide3Title': 'Your meeting is safe',
            'carousel.slide3Desc': 'Direct peer-to-peer WebRTC media connections with live captions, screen sharing, and chat.',
            'carousel.swipeHint': 'Swipe to explore',

            // Home Modals
            'modal.linkTitle': "Here's your joining info",
            'modal.linkDesc': 'Send this to people you want to meet with. Be sure to save it so you can use it later, too.',
            'modal.copyLink': 'Copy meeting link',
            'modal.openMeeting': 'Open meeting',
            'modal.close': 'Close',
            'modal.feedbackTitle': 'Report feedback',
            'modal.feedbackDesc': 'Share suggestions or describe an issue you encountered with Google Meet.',
            'modal.feedbackPlaceholder': 'Describe your feedback...',
            'modal.cancel': 'Cancel',
            'modal.sendFeedback': 'Send feedback',

            // Settings Modal
            'settings.title': 'Settings',
            'settings.audio': 'Audio',
            'settings.video': 'Video',
            'settings.general': 'General',
            'settings.microphone': 'Microphone',
            'settings.checkingMic': 'Checking mic...',
            'settings.micActive': 'Mic active',
            'settings.micSpeaking': 'Speaking...',
            'settings.micBlocked': 'Mic blocked/off',
            'settings.unavailable': 'Unavailable',
            'settings.speakers': 'Speakers',
            'settings.test': 'Test',
            'settings.playing': 'Playing...',
            'settings.camera': 'Camera',
            'settings.startingCam': 'Starting camera preview...',
            'settings.camUnavailableBrowser': 'Camera preview unavailable in this browser.',
            'settings.camDenied': 'Camera unavailable or permission denied.',
            'settings.micUnavailable': 'Microphone unavailable',
            'settings.defaultSpeaker': 'System Default Speaker',
            'settings.camUnavailable': 'Camera unavailable',
            'settings.noDeviceFound': 'No {kind} found',
            'settings.languageLabel': 'Display language',
            'settings.shortcutsTitle': 'Keyboard shortcuts',
            'settings.shortcutMic': 'Turn microphone on / off',
            'settings.shortcutCam': 'Turn camera on / off',
            'settings.shortcutCaptions': 'Toggle live captions',
            'settings.shortcutModal': 'Close active modal',

            // Lobby
            'lobby.camOff': 'Camera is off',
            'lobby.micOn': 'Microphone on',
            'lobby.micMuted': 'Microphone muted',
            'lobby.readyHeading': 'Ready to join?',
            'lobby.copyCodeTitle': 'Click to copy meeting link',
            'lobby.displayNameLabel': 'Your display name',
            'lobby.displayNamePlaceholder': 'Enter your display name',
            'lobby.checkingMedia': 'Checking camera and microphone...',
            'lobby.noHardware': 'No camera/mic detected or permission denied. You can still join.',
            'lobby.micReadyOnly': 'Microphone ready (no camera detected).',
            'lobby.camReadyOnly': 'Camera ready (no microphone detected).',
            'lobby.mediaReady': 'Your camera and microphone are ready.',
            'lobby.joinNow': 'Join now',
            'lobby.presentNow': 'Present now',
            'lobby.switchCamera': 'Switch camera',

            // Active Meeting Top & Stage
            'meeting.presentingBanner': 'You are presenting to everyone',
            'meeting.stopPresenting': 'Stop presenting',
            'meeting.handRaisedBadge': '✋ Hand raised',
            'meeting.youSuffix': ' (You)',
            'meeting.presentingSuffix': ' • Presenting',
            'meeting.pin': 'Pin to screen',
            'meeting.unpin': 'Unpin',
            'meeting.pip': 'Picture-in-Picture',
            'meeting.fullscreen': 'Fullscreen',

            // Control Bar & Mobile More Sheet
            'ctrl.micOff': 'Turn off microphone (Ctrl + D)',
            'ctrl.micOn': 'Turn on microphone (Ctrl + D)',
            'ctrl.camOff': 'Turn off camera (Ctrl + E)',
            'ctrl.camOn': 'Turn on camera (Ctrl + E)',
            'ctrl.captionsOn': 'Turn on captions (C)',
            'ctrl.captionsOff': 'Turn off captions (C)',
            'ctrl.captionsLabel': 'Captions',
            'ctrl.reactTitle': 'Send a reaction',
            'ctrl.reactLabel': 'React',
            'ctrl.presentTitle': 'Present now',
            'ctrl.stopPresentTitle': 'Stop presenting',
            'ctrl.presentLabel': 'Present',
            'ctrl.handRaiseTitle': 'Raise hand',
            'ctrl.handLowerTitle': 'Lower hand',
            'ctrl.handLabel': 'Hand',
            'ctrl.recordStartTitle': 'Record meeting',
            'ctrl.recordStopTitle': 'Stop recording',
            'ctrl.recordLabel': 'Record',
            'ctrl.settingsTitle': 'Settings',
            'ctrl.settingsLabel': 'Settings',
            'ctrl.moreTitle': 'More options',
            'ctrl.moreHeader': 'More controls',
            'ctrl.leaveTitle': 'Leave call',
            'ctrl.infoTitle': 'Meeting details',
            'ctrl.peopleTitle': 'Show everyone',
            'ctrl.chatTitle': 'Chat with everyone',

            // Drawers
            'drawer.infoTitle': 'Meeting details',
            'drawer.joiningInfo': 'Joining info',
            'drawer.copyJoiningInfo': 'Copy joining info',
            'drawer.meetingCode': 'Meeting code',
            'drawer.shareHintHtml': 'Share this meeting link or enter the code <strong>{code}</strong> on the Google Meet home page so others can join this call directly.',
            'drawer.peopleTitle': 'People',
            'drawer.addOthers': 'Add others (Copy link)',
            'drawer.searchPeople': 'Search for people',
            'drawer.inCall': 'In call',
            'drawer.noPeopleFound': 'No matching participants found.',
            'drawer.chatTitle': 'In-call messages',
            'drawer.chatNotice': 'Messages can only be seen by people in the call and are not stored permanently.',
            'drawer.chatEmpty': 'No messages yet. Say hello to everyone in the meeting!',
            'drawer.chatPlaceholder': 'Send a message to everyone',
            'drawer.sendMessage': 'Send message',
            'drawer.you': 'You',

            // Exit Screen
            'exit.returning': 'Returning to home screen in {seconds}s',
            'exit.heading': 'You left the meeting',
            'exit.rejoin': 'Rejoin',
            'exit.returnHome': 'Return to home screen',
            'exit.feedbackHeading': 'How was the audio and video quality?',
            'exit.veryPoor': 'Very Poor',
            'exit.poor': 'Poor',
            'exit.average': 'Average',
            'exit.good': 'Good',
            'exit.excellent': 'Excellent',
            'exit.thanks': 'Thank you for your feedback!',

            // Reactions
            'react.love': 'Love',
            'react.thumbsUp': 'Thumbs up',
            'react.celebrate': 'Celebrate',
            'react.applause': 'Applause',
            'react.laugh': 'Laugh',
            'react.surprised': 'Surprised',
            'react.sad': 'Sad',
            'react.thinking': 'Thinking',
            'react.thumbsDown': 'Thumbs down',

            // Captions Status
            'captions.enabled': 'Live captions enabled — start speaking...',
            'captions.starting': 'Starting live captions...',
            'captions.muted': 'Microphone is muted — unmute to caption your voice.',
            'captions.listening': 'Listening — speak clearly into your microphone...',
            'captions.listeningShort': 'Listening...',
            'captions.denied': 'Speech recognition permission denied.',
            'captions.networkError': 'Speech service network error — retrying... (Requires internet & Chrome/Edge)',
            'captions.noMic': 'No microphone detected for captions.',
            'captions.unsupported': 'Live speech captions are not supported in this browser (use Chrome or Edge).',

            // Toasts
            'toast.storageFull': 'Could not save account data (browser storage full).',
            'toast.oneAccountRequired': 'At least one account is required.',
            'toast.switchedAccount': 'Switched to "{name}"',
            'toast.accountRemoved': 'Account removed',
            'toast.accountCreated': 'Created account "{name}"',
            'toast.photoUpdated': 'Profile picture updated',
            'toast.photoFailed': 'Could not update profile picture.',
            'toast.photoRemoved': 'Profile picture removed',
            'toast.nameSaved': 'Display name saved as "{name}"',
            'toast.enterFeedback': 'Please enter your feedback before submitting.',
            'toast.feedbackSubmitted': 'Thank you! Your feedback has been submitted.',
            'toast.createFailed': 'Failed to create meeting.',
            'toast.instantFailed': 'Failed to start instant meeting.',
            'toast.linkCopied': 'Copied meeting link',
            'toast.copyFailed': 'Copy failed. Select and copy manually.',
            'toast.joiningLinkCopied': 'Joining link copied to clipboard',
            'toast.couldNotCopy': 'Could not copy link',
            'toast.micUpdated': 'Microphone updated',
            'toast.camUpdated': 'Camera updated',
            'toast.speakerUpdated': 'Speaker updated',
            'toast.userJoined': '{name} joined the meeting',
            'toast.userLeft': '{name} left the meeting',
            'toast.screenStopped': 'Screen sharing stopped',
            'toast.screenPresenting': 'You are presenting your screen',
            'toast.screenFailed': 'Unable to start screen sharing.',
            'toast.screenUnsupportedMobile': 'Screen sharing is not supported on this mobile browser.',
            'toast.noOtherCamera': 'No other camera available to switch to.',
            'toast.switchedRear': 'Switched to rear camera',
            'toast.switchedFront': 'Switched to front camera',
            'toast.joinFailed': 'Could not join the meeting.',
            'toast.pipUnsupported': 'Picture-in-Picture is not supported in this browser.',
            'toast.pipNoVideo': 'No active video stream available for Picture-in-Picture.',
            'toast.pipFailed': 'Unable to toggle Picture-in-Picture.',
            'toast.fullscreenUnavailable': 'Fullscreen mode is unavailable.',
            'toast.handRaised': 'You raised your hand',
            'toast.handLowered': 'You lowered your hand',
            'toast.remoteHandRaised': '{name} raised their hand ✋',
            'toast.remotePresentingStart': '{name} started presenting',
            'toast.remotePresentingStop': '{name} stopped presenting',
            'toast.captionsOn': 'Live captions turned on',
            'toast.captionsOff': 'Live captions turned off',
            'toast.captionsDenied': 'Microphone speech recognition permission denied.',
            'toast.recUnsupported': 'Meeting recording is not supported in this browser.',
            'toast.recNeedMedia': 'Enable your camera, microphone, or screen share to start recording.',
            'toast.recSaved': 'Recording saved as WebM file',
            'toast.recStarted': 'Recording started',
            'toast.recFailed': 'Unable to start recording: {reason}',
            'toast.chatSendFailed': 'Failed to send message',
            'toast.langChanged': 'Language switched to {lang}',
        },

        zh: {
            // Page titles
            'page.homeTitle': 'Google Meet — 面向所有人的视频通话与会议',
            'page.roomTitle': 'Meet — {code}',

            // Navbar & Language
            'nav.support': '帮助与支持',
            'nav.settings': '设置',
            'nav.language': '语言',
            'nav.profile': '用户资料',
            'nav.switchAccount': '切换账号或编辑资料',
            'nav.shortcuts': '键盘快捷键',
            'nav.feedback': '提交反馈',
            'nav.activeAccount': '当前标签页使用的账号',
            'nav.changePhoto': '更换头像',
            'nav.removePhoto': '移除',
            'nav.displayName': '显示名称',
            'nav.enterNamePlaceholder': '输入您的名称',
            'nav.saveName': '保存名称',
            'nav.accounts': '账号列表',
            'nav.addAccount': '添加其他账号',
            'nav.activeBadge': '当前',
            'nav.removeAccount': '移除 {name}',

            // Home Hero
            'home.badge': '高清点对点 • 支持电脑、平板和手机',
            'home.headingHtml': '面向所有人的<span class="text-gradient">视频通话与会议</span>',
            'home.subtitle': '无论身在何处，随时在任何设备上通过高清实时视频会议连接、协作与分享。',
            'home.newMeeting': '发起新会议',
            'home.createLater': '创建稍后使用的会议',
            'home.startInstant': '发起即时会议',
            'home.codePlaceholder': '输入会议代码或链接',
            'home.join': '加入',
            'home.footerNoteHtml': '输入 <strong>xxx-xxxx-xxx</strong> 格式的会议代码，或粘贴会议链接即可立即加入。',
            'home.featWebrtc': '高清 WebRTC',
            'home.featCaptions': '实时字幕',
            'home.featDevices': '电脑、平板与手机',
            'home.invalidCode': '会议代码无效，请使用 xxx-xxxx-xxx 格式。',
            'home.validateError': '目前无法验证会议代码，请稍后重试。',

            // Home Carousel
            'carousel.slide1Title': '获取可分享的会议链接',
            'carousel.slide1DescHtml': '点击<strong>发起新会议</strong>，即可获取可发送给与会者的邀请链接。',
            'carousel.slide2Title': '提前安排会议',
            'carousel.slide2Desc': '创建稍后使用的会议，复制加入链接，邀请任何使用浏览器的人加入。',
            'carousel.slide3Title': '安全私密的会议体验',
            'carousel.slide3Desc': '点对点 WebRTC 实时音视频连接，支持实时字幕、屏幕共享和会议聊天。',
            'carousel.swipeHint': '左右滑动浏览',

            // Home Modals
            'modal.linkTitle': '这是您的会议加入信息',
            'modal.linkDesc': '将此链接发送给您想邀请的人，并妥善保存以便日后使用。',
            'modal.copyLink': '复制会议链接',
            'modal.openMeeting': '打开会议',
            'modal.close': '关闭',
            'modal.feedbackTitle': '提交反馈',
            'modal.feedbackDesc': '分享您的建议，或描述您在使用 Google Meet 时遇到的问题。',
            'modal.feedbackPlaceholder': '请描述您的反馈内容...',
            'modal.cancel': '取消',
            'modal.sendFeedback': '发送反馈',

            // Settings Modal
            'settings.title': '设置',
            'settings.audio': '音频',
            'settings.video': '视频',
            'settings.general': '常规',
            'settings.microphone': '麦克风',
            'settings.checkingMic': '正在检测麦克风...',
            'settings.micActive': '麦克风已开启',
            'settings.micSpeaking': '正在说话...',
            'settings.micBlocked': '麦克风已禁用/关闭',
            'settings.unavailable': '不可用',
            'settings.speakers': '扬声器',
            'settings.test': '测试',
            'settings.playing': '播放中...',
            'settings.camera': '摄像头',
            'settings.startingCam': '正在启动摄像头预览...',
            'settings.camUnavailableBrowser': '当前浏览器不支持摄像头预览。',
            'settings.camDenied': '摄像头不可用或权限被拒绝。',
            'settings.micUnavailable': '麦克风不可用',
            'settings.defaultSpeaker': '系统默认扬声器',
            'settings.camUnavailable': '摄像头不可用',
            'settings.noDeviceFound': '未检测到{kind}',
            'settings.languageLabel': '界面语言',
            'settings.shortcutsTitle': '键盘快捷键',
            'settings.shortcutMic': '开启 / 关闭麦克风',
            'settings.shortcutCam': '开启 / 关闭摄像头',
            'settings.shortcutCaptions': '开启 / 关闭实时字幕',
            'settings.shortcutModal': '关闭当前弹窗',

            // Lobby
            'lobby.camOff': '摄像头已关闭',
            'lobby.micOn': '麦克风已开启',
            'lobby.micMuted': '麦克风已静音',
            'lobby.readyHeading': '准备好加入了吗？',
            'lobby.copyCodeTitle': '点击复制会议链接',
            'lobby.displayNameLabel': '您的显示名称',
            'lobby.displayNamePlaceholder': '输入您的显示名称',
            'lobby.checkingMedia': '正在检测摄像头和麦克风...',
            'lobby.noHardware': '未检测到摄像头/麦克风或权限被拒绝，您仍可加入会议。',
            'lobby.micReadyOnly': '麦克风已就绪（未检测到摄像头）。',
            'lobby.camReadyOnly': '摄像头已就绪（未检测到麦克风）。',
            'lobby.mediaReady': '您的摄像头和麦克风已准备就绪。',
            'lobby.joinNow': '立即加入',
            'lobby.presentNow': '立即共享屏幕',
            'lobby.switchCamera': '切换前后摄像头',

            // Active Meeting Top & Stage
            'meeting.presentingBanner': '您正在向所有人共享屏幕',
            'meeting.stopPresenting': '停止共享',
            'meeting.handRaisedBadge': '✋ 已举手',
            'meeting.youSuffix': '（您）',
            'meeting.presentingSuffix': ' • 共享中',
            'meeting.pin': '固定到主画面',
            'meeting.unpin': '取消固定',
            'meeting.pip': '画中画',
            'meeting.fullscreen': '全屏',

            // Control Bar & Mobile More Sheet
            'ctrl.micOff': '关闭麦克风 (Ctrl + D)',
            'ctrl.micOn': '开启麦克风 (Ctrl + D)',
            'ctrl.camOff': '关闭摄像头 (Ctrl + E)',
            'ctrl.camOn': '开启摄像头 (Ctrl + E)',
            'ctrl.captionsOn': '开启字幕 (C)',
            'ctrl.captionsOff': '关闭字幕 (C)',
            'ctrl.captionsLabel': '字幕',
            'ctrl.reactTitle': '发送表情回应',
            'ctrl.reactLabel': '表情',
            'ctrl.presentTitle': '立即共享屏幕',
            'ctrl.stopPresentTitle': '停止共享屏幕',
            'ctrl.presentLabel': '共享',
            'ctrl.handRaiseTitle': '举手',
            'ctrl.handLowerTitle': '放下手',
            'ctrl.handLabel': '举手',
            'ctrl.recordStartTitle': '录制会议',
            'ctrl.recordStopTitle': '停止录制',
            'ctrl.recordLabel': '录制',
            'ctrl.settingsTitle': '设置',
            'ctrl.settingsLabel': '设置',
            'ctrl.moreTitle': '更多选项',
            'ctrl.moreHeader': '更多控制',
            'ctrl.leaveTitle': '离开通话',
            'ctrl.infoTitle': '会议详情',
            'ctrl.peopleTitle': '显示所有成员',
            'ctrl.chatTitle': '与所有人聊天',

            // Drawers
            'drawer.infoTitle': '会议详情',
            'drawer.joiningInfo': '加入信息',
            'drawer.copyJoiningInfo': '复制加入信息',
            'drawer.meetingCode': '会议代码',
            'drawer.shareHintHtml': '分享此会议链接，或在 Google Meet 首页输入代码 <strong>{code}</strong>，其他人即可直接加入通话。',
            'drawer.peopleTitle': '成员',
            'drawer.addOthers': '邀请他人（复制链接）',
            'drawer.searchPeople': '搜索成员',
            'drawer.inCall': '通话中',
            'drawer.noPeopleFound': '未找到匹配的成员。',
            'drawer.chatTitle': '通话内消息',
            'drawer.chatNotice': '消息仅对当前通话中的成员可见，不会永久保存。',
            'drawer.chatEmpty': '暂无消息，快向会议里的大家打个招呼吧！',
            'drawer.chatPlaceholder': '向所有人发送消息',
            'drawer.sendMessage': '发送消息',
            'drawer.you': '您',

            // Exit Screen
            'exit.returning': '{seconds} 秒后返回主屏幕',
            'exit.heading': '您已离开会议',
            'exit.rejoin': '重新加入',
            'exit.returnHome': '返回主屏幕',
            'exit.feedbackHeading': '这次通话的音视频质量如何？',
            'exit.veryPoor': '非常差',
            'exit.poor': '较差',
            'exit.average': '一般',
            'exit.good': '良好',
            'exit.excellent': '极佳',
            'exit.thanks': '感谢您的反馈！',

            // Reactions
            'react.love': '喜爱',
            'react.thumbsUp': '点赞',
            'react.celebrate': '庆祝',
            'react.applause': '鼓掌',
            'react.laugh': '大笑',
            'react.surprised': '惊讶',
            'react.sad': '难过',
            'react.thinking': '思考',
            'react.thumbsDown': '踩',

            // Captions Status
            'captions.enabled': '已开启实时字幕 — 请开始说话...',
            'captions.starting': '正在启动实时字幕...',
            'captions.muted': '麦克风已静音 — 取消静音即可识别语音字幕。',
            'captions.listening': '正在聆听 — 请清晰地对着麦克风说话...',
            'captions.listeningShort': '正在聆听...',
            'captions.denied': '语音识别权限被拒绝。',
            'captions.networkError': '语音服务网络异常 — 正在重试...（需要联网及 Chrome/Edge）',
            'captions.noMic': '未检测到可用于字幕的麦克风。',
            'captions.unsupported': '当前浏览器不支持实时语音字幕（请使用 Chrome 或 Edge）。',

            // Toasts
            'toast.storageFull': '无法保存账号数据（浏览器存储空间已满）。',
            'toast.oneAccountRequired': '至少需要保留一个账号。',
            'toast.switchedAccount': '已切换为“{name}”',
            'toast.accountRemoved': '账号已移除',
            'toast.accountCreated': '已创建账号“{name}”',
            'toast.photoUpdated': '头像已更新',
            'toast.photoFailed': '无法更新头像。',
            'toast.photoRemoved': '头像已移除',
            'toast.nameSaved': '显示名称已保存为“{name}”',
            'toast.enterFeedback': '提交前请先输入反馈内容。',
            'toast.feedbackSubmitted': '感谢您！您的反馈已提交。',
            'toast.createFailed': '创建会议失败。',
            'toast.instantFailed': '发起即时会议失败。',
            'toast.linkCopied': '已复制会议链接',
            'toast.copyFailed': '复制失败，请手动选择复制。',
            'toast.joiningLinkCopied': '已复制加入链接到剪贴板',
            'toast.couldNotCopy': '无法复制链接',
            'toast.micUpdated': '麦克风已更新',
            'toast.camUpdated': '摄像头已更新',
            'toast.speakerUpdated': '扬声器已更新',
            'toast.userJoined': '{name} 加入了会议',
            'toast.userLeft': '{name} 离开了会议',
            'toast.screenStopped': '屏幕共享已停止',
            'toast.screenPresenting': '您正在共享屏幕',
            'toast.screenFailed': '无法启动屏幕共享。',
            'toast.screenUnsupportedMobile': '此移动浏览器暂不支持屏幕共享。',
            'toast.noOtherCamera': '未检测到可切换的其他摄像头。',
            'toast.switchedRear': '已切换至后置摄像头',
            'toast.switchedFront': '已切换至前置摄像头',
            'toast.joinFailed': '无法加入会议。',
            'toast.pipUnsupported': '当前浏览器不支持画中画功能。',
            'toast.pipNoVideo': '当前没有可用于画中画的视频流。',
            'toast.pipFailed': '无法切换画中画模式。',
            'toast.fullscreenUnavailable': '全屏模式不可用。',
            'toast.handRaised': '您已举手',
            'toast.handLowered': '您已放下手',
            'toast.remoteHandRaised': '{name} 举手了 ✋',
            'toast.remotePresentingStart': '{name} 开始共享屏幕',
            'toast.remotePresentingStop': '{name} 停止了屏幕共享',
            'toast.captionsOn': '已开启实时字幕',
            'toast.captionsOff': '已关闭实时字幕',
            'toast.captionsDenied': '麦克风语音识别权限被拒绝。',
            'toast.recUnsupported': '当前浏览器不支持会议录制。',
            'toast.recNeedMedia': '请先开启摄像头、麦克风或屏幕共享再开始录制。',
            'toast.recSaved': '录制文件已保存为 WebM 格式',
            'toast.recStarted': '录制已开始',
            'toast.recFailed': '无法开始录制：{reason}',
            'toast.chatSendFailed': '消息发送失败',
            'toast.langChanged': '语言已切换为 {lang}',
        },

        ms: {
            // Page titles
            'page.homeTitle': 'Google Meet — Panggilan video dan mesyuarat untuk semua',
            'page.roomTitle': 'Meet — {code}',

            // Navbar & Language
            'nav.support': 'Sokongan',
            'nav.settings': 'Tetapan',
            'nav.language': 'Bahasa',
            'nav.profile': 'Profil pengguna',
            'nav.switchAccount': 'Tukar akaun atau sunting profil',
            'nav.shortcuts': 'Pintasan papan kekunci',
            'nav.feedback': 'Laporkan maklum balas',
            'nav.activeAccount': 'Akaun aktif dalam tab ini',
            'nav.changePhoto': 'Tukar foto',
            'nav.removePhoto': 'Buang',
            'nav.displayName': 'Nama paparan',
            'nav.enterNamePlaceholder': 'Masukkan nama anda',
            'nav.saveName': 'Simpan Nama',
            'nav.accounts': 'Akaun',
            'nav.addAccount': 'Tambah akaun lain',
            'nav.activeBadge': 'Aktif',
            'nav.removeAccount': 'Buang {name}',

            // Home Hero
            'home.badge': 'HD Rakan-ke-Rakan • PC, Tablet & Telefon',
            'home.headingHtml': 'Panggilan video dan mesyuarat <span class="text-gradient">untuk semua</span>',
            'home.subtitle': 'Berhubung, bekerjasama, dan raikan dari mana-mana sahaja dengan mesyuarat video masa nyata yang jelas pada mana-mana peranti.',
            'home.newMeeting': 'Mesyuarat baharu',
            'home.createLater': 'Cipta mesyuarat untuk kemudian',
            'home.startInstant': 'Mulakan mesyuarat segera',
            'home.codePlaceholder': 'Masukkan kod atau pautan',
            'home.join': 'Sertai',
            'home.footerNoteHtml': 'Masukkan kod mesyuarat dalam format <strong>xxx-xxxx-xxx</strong> atau tampal URL mesyuarat untuk sertai terus.',
            'home.featWebrtc': 'HD WebRTC',
            'home.featCaptions': 'Sari Kata Langsung',
            'home.featDevices': 'PC, Tablet & Telefon',
            'home.invalidCode': 'Kod mesyuarat tidak sah. Gunakan format xxx-xxxx-xxx.',
            'home.validateError': 'Tidak dapat mengesahkan mesyuarat buat masa ini.',

            // Home Carousel
            'carousel.slide1Title': 'Dapatkan pautan untuk dikongsi',
            'carousel.slide1DescHtml': 'Klik <strong>Mesyuarat baharu</strong> untuk mendapatkan pautan yang boleh dihantar kepada rakan mesyuarat anda.',
            'carousel.slide2Title': 'Rancang lebih awal',
            'carousel.slide2Desc': 'Cipta mesyuarat untuk kemudian, salin pautan penyertaan, dan jemput sesiapa sahaja dengan pelayar web.',
            'carousel.slide3Title': 'Mesyuarat anda selamat',
            'carousel.slide3Desc': 'Sambungan media WebRTC terus dengan sari kata langsung, perkongsian skrin, dan sembang.',
            'carousel.swipeHint': 'Leret untuk meneroka',

            // Home Modals
            'modal.linkTitle': 'Ini maklumat penyertaan anda',
            'modal.linkDesc': 'Hantar ini kepada orang yang ingin anda temui. Pastikan anda menyimpannya untuk digunakan kemudian juga.',
            'modal.copyLink': 'Salin pautan mesyuarat',
            'modal.openMeeting': 'Buka mesyuarat',
            'modal.close': 'Tutup',
            'modal.feedbackTitle': 'Laporkan maklum balas',
            'modal.feedbackDesc': 'Kongsi cadangan atau nyatakan masalah yang anda hadapi dengan Google Meet.',
            'modal.feedbackPlaceholder': 'Nyatakan maklum balas anda...',
            'modal.cancel': 'Batal',
            'modal.sendFeedback': 'Hantar maklum balas',

            // Settings Modal
            'settings.title': 'Tetapan',
            'settings.audio': 'Audio',
            'settings.video': 'Video',
            'settings.general': 'Umum',
            'settings.microphone': 'Mikrofon',
            'settings.checkingMic': 'Menyemak mikrofon...',
            'settings.micActive': 'Mikrofon aktif',
            'settings.micSpeaking': 'Sedang bercakap...',
            'settings.micBlocked': 'Mikrofon disekat/mati',
            'settings.unavailable': 'Tidak tersedia',
            'settings.speakers': 'Pembesar suara',
            'settings.test': 'Uji',
            'settings.playing': 'Memainkan...',
            'settings.camera': 'Kamera',
            'settings.startingCam': 'Memulakan pratonton kamera...',
            'settings.camUnavailableBrowser': 'Pratonton kamera tidak tersedia dalam pelayar ini.',
            'settings.camDenied': 'Kamera tidak tersedia atau kebenaran ditolak.',
            'settings.micUnavailable': 'Mikrofon tidak tersedia',
            'settings.defaultSpeaker': 'Pembesar Suara Lalai Sistem',
            'settings.camUnavailable': 'Kamera tidak tersedia',
            'settings.noDeviceFound': 'Tiada {kind} ditemui',
            'settings.languageLabel': 'Bahasa paparan',
            'settings.shortcutsTitle': 'Pintasan papan kekunci',
            'settings.shortcutMic': 'Hidupkan / matikan mikrofon',
            'settings.shortcutCam': 'Hidupkan / matikan kamera',
            'settings.shortcutCaptions': 'Togol sari kata langsung',
            'settings.shortcutModal': 'Tutup tetingkap aktif',

            // Lobby
            'lobby.camOff': 'Kamera dimatikan',
            'lobby.micOn': 'Mikrofon dihidupkan',
            'lobby.micMuted': 'Mikrofon dibisukan',
            'lobby.readyHeading': 'Bersedia untuk sertai?',
            'lobby.copyCodeTitle': 'Klik untuk salin pautan mesyuarat',
            'lobby.displayNameLabel': 'Nama paparan anda',
            'lobby.displayNamePlaceholder': 'Masukkan nama paparan anda',
            'lobby.checkingMedia': 'Menyemak kamera dan mikrofon...',
            'lobby.noHardware': 'Tiada kamera/mikrofon dikesan atau kebenaran ditolak. Anda masih boleh sertai.',
            'lobby.micReadyOnly': 'Mikrofon sedia (tiada kamera dikesan).',
            'lobby.camReadyOnly': 'Kamera sedia (tiada mikrofon dikesan).',
            'lobby.mediaReady': 'Kamera dan mikrofon anda sudah sedia.',
            'lobby.joinNow': 'Sertai sekarang',
            'lobby.presentNow': 'Bentang sekarang',
            'lobby.switchCamera': 'Tukar kamera',

            // Active Meeting Top & Stage
            'meeting.presentingBanner': 'Anda sedang membentang kepada semua orang',
            'meeting.stopPresenting': 'Henti membentang',
            'meeting.handRaisedBadge': '✋ Tangan diangkat',
            'meeting.youSuffix': ' (Anda)',
            'meeting.presentingSuffix': ' • Membentang',
            'meeting.pin': 'Semat ke skrin',
            'meeting.unpin': 'Nyahsemat',
            'meeting.pip': 'Gambar-dalam-Gambar',
            'meeting.fullscreen': 'Skrin penuh',

            // Control Bar & Mobile More Sheet
            'ctrl.micOff': 'Matikan mikrofon (Ctrl + D)',
            'ctrl.micOn': 'Hidupkan mikrofon (Ctrl + D)',
            'ctrl.camOff': 'Matikan kamera (Ctrl + E)',
            'ctrl.camOn': 'Hidupkan kamera (Ctrl + E)',
            'ctrl.captionsOn': 'Hidupkan sari kata (C)',
            'ctrl.captionsOff': 'Matikan sari kata (C)',
            'ctrl.captionsLabel': 'Sari Kata',
            'ctrl.reactTitle': 'Hantar reaksi',
            'ctrl.reactLabel': 'Reaksi',
            'ctrl.presentTitle': 'Bentang sekarang',
            'ctrl.stopPresentTitle': 'Henti membentang',
            'ctrl.presentLabel': 'Bentang',
            'ctrl.handRaiseTitle': 'Angkat tangan',
            'ctrl.handLowerTitle': 'Turunkan tangan',
            'ctrl.handLabel': 'Tangan',
            'ctrl.recordStartTitle': 'Rakam mesyuarat',
            'ctrl.recordStopTitle': 'Henti rakam',
            'ctrl.recordLabel': 'Rakam',
            'ctrl.settingsTitle': 'Tetapan',
            'ctrl.settingsLabel': 'Tetapan',
            'ctrl.moreTitle': 'Pilihan lain',
            'ctrl.moreHeader': 'Kawalan tambahan',
            'ctrl.leaveTitle': 'Tinggalkan panggilan',
            'ctrl.infoTitle': 'Butiran mesyuarat',
            'ctrl.peopleTitle': 'Tunjukkan semua orang',
            'ctrl.chatTitle': 'Sembang dengan semua orang',

            // Drawers
            'drawer.infoTitle': 'Butiran mesyuarat',
            'drawer.joiningInfo': 'Maklumat penyertaan',
            'drawer.copyJoiningInfo': 'Salin maklumat penyertaan',
            'drawer.meetingCode': 'Kod mesyuarat',
            'drawer.shareHintHtml': 'Kongsi pautan mesyuarat ini atau masukkan kod <strong>{code}</strong> di halaman utama Google Meet supaya orang lain dapat menyertai panggilan ini.',
            'drawer.peopleTitle': 'Peserta',
            'drawer.addOthers': 'Tambah peserta (Salin pautan)',
            'drawer.searchPeople': 'Cari peserta',
            'drawer.inCall': 'Dalam panggilan',
            'drawer.noPeopleFound': 'Tiada peserta yang sepadan ditemui.',
            'drawer.chatTitle': 'Mesej dalam panggilan',
            'drawer.chatNotice': 'Mesej hanya boleh dilihat oleh peserta dalam panggilan dan tidak disimpan secara kekal.',
            'drawer.chatEmpty': 'Belum ada mesej. Ucapkan salam kepada semua orang dalam mesyuarat!',
            'drawer.chatPlaceholder': 'Hantar mesej kepada semua orang',
            'drawer.sendMessage': 'Hantar mesej',
            'drawer.you': 'Anda',

            // Exit Screen
            'exit.returning': 'Kembali ke skrin utama dalam {seconds}s',
            'exit.heading': 'Anda telah meninggalkan mesyuarat',
            'exit.rejoin': 'Sertai semula',
            'exit.returnHome': 'Kembali ke skrin utama',
            'exit.feedbackHeading': 'Bagaimanakah kualiti audio dan video?',
            'exit.veryPoor': 'Sangat Lemah',
            'exit.poor': 'Lemah',
            'exit.average': 'Sederhana',
            'exit.good': 'Baik',
            'exit.excellent': 'Cemerlang',
            'exit.thanks': 'Terima kasih atas maklum balas anda!',

            // Reactions
            'react.love': 'Suka',
            'react.thumbsUp': 'Bagus',
            'react.celebrate': 'Raikan',
            'react.applause': 'Tepukan',
            'react.laugh': 'Ketawa',
            'react.surprised': 'Terkejut',
            'react.sad': 'Sedih',
            'react.thinking': 'Berfikir',
            'react.thumbsDown': 'Tidak suka',

            // Captions Status
            'captions.enabled': 'Sari kata langsung diaktifkan — mula bercakap...',
            'captions.starting': 'Memulakan sari kata langsung...',
            'captions.muted': 'Mikrofon dibisukan — nyahbisu untuk sari kata suara anda.',
            'captions.listening': 'Mendengar — bercakap dengan jelas ke mikrofon anda...',
            'captions.listeningShort': 'Mendengar...',
            'captions.denied': 'Kebenaran pengecaman suara ditolak.',
            'captions.networkError': 'Ralat rangkaian perkhidmatan suara — mencuba semula... (Perlukan internet & Chrome/Edge)',
            'captions.noMic': 'Tiada mikrofon dikesan untuk sari kata.',
            'captions.unsupported': 'Sari kata suara langsung tidak disokong dalam pelayar ini (gunakan Chrome atau Edge).',

            // Toasts
            'toast.storageFull': 'Tidak dapat menyimpan data akaun (storan pelayar penuh).',
            'toast.oneAccountRequired': 'Sekurang-kurangnya satu akaun diperlukan.',
            'toast.switchedAccount': 'Ditukar kepada "{name}"',
            'toast.accountRemoved': 'Akaun dibuang',
            'toast.accountCreated': 'Akaun "{name}" dicipta',
            'toast.photoUpdated': 'Gambar profil dikemas kini',
            'toast.photoFailed': 'Tidak dapat mengemas kini gambar profil.',
            'toast.photoRemoved': 'Gambar profil dibuang',
            'toast.nameSaved': 'Nama paparan disimpan sebagai "{name}"',
            'toast.enterFeedback': 'Sila masukkan maklum balas anda sebelum menghantar.',
            'toast.feedbackSubmitted': 'Terima kasih! Maklum balas anda telah dihantar.',
            'toast.createFailed': 'Gagal mencipta mesyuarat.',
            'toast.instantFailed': 'Gagal memulakan mesyuarat segera.',
            'toast.linkCopied': 'Pautan mesyuarat disalin',
            'toast.copyFailed': 'Gagal menyalin. Pilih dan salin secara manual.',
            'toast.joiningLinkCopied': 'Pautan penyertaan disalin ke papan keratan',
            'toast.couldNotCopy': 'Tidak dapat menyalin pautan',
            'toast.micUpdated': 'Mikrofon dikemas kini',
            'toast.camUpdated': 'Kamera dikemas kini',
            'toast.speakerUpdated': 'Pembesar suara dikemas kini',
            'toast.userJoined': '{name} menyertai mesyuarat',
            'toast.userLeft': '{name} meninggalkan mesyuarat',
            'toast.screenStopped': 'Perkongsian skrin dihentikan',
            'toast.screenPresenting': 'Anda sedang membentangkan skrin anda',
            'toast.screenFailed': 'Tidak dapat memulakan perkongsian skrin.',
            'toast.screenUnsupportedMobile': 'Perkongsian skrin tidak disokong pada pelayar mudah alih ini.',
            'toast.noOtherCamera': 'Tiada kamera lain tersedia untuk ditukar.',
            'toast.switchedRear': 'Ditukar ke kamera belakang',
            'toast.switchedFront': 'Ditukar ke kamera hadapan',
            'toast.joinFailed': 'Tidak dapat menyertai mesyuarat.',
            'toast.pipUnsupported': 'Gambar-dalam-Gambar tidak disokong dalam pelayar ini.',
            'toast.pipNoVideo': 'Tiada strim video aktif untuk Gambar-dalam-Gambar.',
            'toast.pipFailed': 'Tidak dapat menogol Gambar-dalam-Gambar.',
            'toast.fullscreenUnavailable': 'Mod skrin penuh tidak tersedia.',
            'toast.handRaised': 'Anda mengangkat tangan',
            'toast.handLowered': 'Anda menurunkan tangan',
            'toast.remoteHandRaised': '{name} mengangkat tangan ✋',
            'toast.remotePresentingStart': '{name} mula membentang',
            'toast.remotePresentingStop': '{name} berhenti membentang',
            'toast.captionsOn': 'Sari kata langsung dihidupkan',
            'toast.captionsOff': 'Sari kata langsung dimatikan',
            'toast.captionsDenied': 'Kebenaran pengecaman suara mikrofon ditolak.',
            'toast.recUnsupported': 'Rakaman mesyuarat tidak disokong dalam pelayar ini.',
            'toast.recNeedMedia': 'Aktifkan kamera, mikrofon atau perkongsian skrin untuk mula merakam.',
            'toast.recSaved': 'Rakaman disimpan sebagai fail WebM',
            'toast.recStarted': 'Rakaman dimulakan',
            'toast.recFailed': 'Tidak dapat memulakan rakaman: {reason}',
            'toast.chatSendFailed': 'Gagal menghantar mesej',
            'toast.langChanged': 'Bahasa ditukar ke {lang}',
        },
    };

    let currentLang = 'en';

    function detectInitialLang() {
        try {
            const saved = localStorage.getItem(STORAGE_LANG_KEY);
            if (saved && SUPPORTED_LANGS.includes(saved)) {
                return saved;
            }
        } catch (_) {
            // ignore
        }
        return 'en';
    }

    function interpolate(template, vars) {
        if (!vars || typeof vars !== 'object') return template;
        return String(template).replace(/\{(\w+)\}/g, (_, key) => (
            Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : `{${key}}`
        ));
    }

    function t(key, vars) {
        const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.en;
        const raw = Object.prototype.hasOwnProperty.call(dict, key)
            ? dict[key]
            : (TRANSLATIONS.en[key] ?? key);
        return interpolate(raw, vars);
    }

    function getLang() {
        return currentLang;
    }

    function getMeta(lang = currentLang) {
        return LANG_META[lang] || LANG_META.en;
    }

    function getLocale() {
        return getMeta().locale;
    }

    function getSpeechLang() {
        return getMeta().speechLang;
    }

    function applyTranslations(root = document) {
        const meta = getMeta();
        document.documentElement.lang = meta.code;

        const roomPage = document.getElementById('roomPage');
        if (roomPage) {
            document.title = t('page.roomTitle', { code: roomPage.dataset.roomCode || '' });
        } else if (document.getElementById('homePage')) {
            document.title = t('page.homeTitle');
        }

        root.querySelectorAll('[data-i18n]').forEach((el) => {
            const key = el.getAttribute('data-i18n');
            if (!key) return;
            const vars = el.dataset.i18nCode ? { code: el.dataset.i18nCode } : undefined;
            el.textContent = t(key, vars);
        });

        root.querySelectorAll('[data-i18n-html]').forEach((el) => {
            const key = el.getAttribute('data-i18n-html');
            if (!key) return;
            const vars = el.dataset.i18nCode ? { code: el.dataset.i18nCode } : undefined;
            el.innerHTML = t(key, vars);
        });

        root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
            const key = el.getAttribute('data-i18n-placeholder');
            if (key) el.setAttribute('placeholder', t(key));
        });

        root.querySelectorAll('[data-i18n-title]').forEach((el) => {
            const key = el.getAttribute('data-i18n-title');
            if (key) el.setAttribute('title', t(key));
        });

        root.querySelectorAll('[data-i18n-aria]').forEach((el) => {
            const key = el.getAttribute('data-i18n-aria');
            if (key) el.setAttribute('aria-label', t(key));
        });

        // Update navbar language pill badges & active option buttons
        document.querySelectorAll('[data-lang-current-label]').forEach((el) => {
            el.textContent = meta.short;
        });

        document.querySelectorAll('[data-lang-choice]').forEach((btn) => {
            const active = btn.getAttribute('data-lang-choice') === currentLang;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
    }

    function setLang(lang, options = {}) {
        const next = SUPPORTED_LANGS.includes(lang) ? lang : 'en';
        const changed = next !== currentLang;
        currentLang = next;
        try {
            localStorage.setItem(STORAGE_LANG_KEY, currentLang);
        } catch (_) {
            // ignore
        }
        applyTranslations(document);
        if (changed || options.forceEvent) {
            window.dispatchEvent(new CustomEvent('gm:langchange', {
                detail: { lang: currentLang, meta: getMeta(), silent: Boolean(options.silent) },
            }));
        }
        return currentLang;
    }

    function bindLanguageControls() {
        // Navbar dropdown toggle(s)
        document.querySelectorAll('[data-lang-toggle]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const wrap = btn.closest('.nav-item-wrap');
                const menu = wrap?.querySelector('.lang-dropdown');
                if (!menu) return;
                const wasHidden = menu.classList.contains('hidden');
                // Close any other open dropdown menus
                document.querySelectorAll('.dropdown-menu').forEach((m) => m.classList.add('hidden'));
                document.querySelectorAll('.icon-btn.active, .profile-btn.active, .lang-switcher-btn.active').forEach((el) => {
                    if (!el.classList.contains('drawer-toggle-btn')) {
                        el.classList.remove('active');
                    }
                });
                if (wasHidden) {
                    menu.classList.remove('hidden');
                    btn.classList.add('active');
                    btn.setAttribute('aria-expanded', 'true');
                } else {
                    btn.setAttribute('aria-expanded', 'false');
                }
            });
        });

        document.querySelectorAll('.lang-dropdown').forEach((menu) => {
            menu.addEventListener('click', (e) => e.stopPropagation());
        });

        // Choice buttons (in navbar dropdown AND in Settings modal)
        document.querySelectorAll('[data-lang-choice]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const chosen = btn.getAttribute('data-lang-choice');
                if (!chosen) return;
                setLang(chosen);
                document.querySelectorAll('.lang-dropdown').forEach((m) => m.classList.add('hidden'));
                document.querySelectorAll('[data-lang-toggle]').forEach((b) => {
                    b.classList.remove('active');
                    b.setAttribute('aria-expanded', 'false');
                });
            });
        });

        document.addEventListener('click', () => {
            document.querySelectorAll('.lang-dropdown').forEach((m) => m.classList.add('hidden'));
            document.querySelectorAll('[data-lang-toggle]').forEach((b) => {
                b.classList.remove('active');
                b.setAttribute('aria-expanded', 'false');
            });
        });
    }

    currentLang = detectInitialLang();

    window.MeetI18n = {
        t,
        getLang,
        setLang,
        getMeta,
        getLocale,
        getSpeechLang,
        applyTranslations,
        SUPPORTED_LANGS,
        LANG_META,
    };

    document.addEventListener('DOMContentLoaded', () => {
        applyTranslations(document);
        bindLanguageControls();
    });
})();
