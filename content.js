// Tamil Voice Prompt Typer - Content Script v3.0
// Isolated Shadow DOM UI, Synced Settings, Smart Tanglish NLP, Voice Commands & Reliable Text Insertion.

(function () {
  'use strict';

  // Prevent duplicate injection & skip non-HTML documents (SVG/XML)
  if (window.__TAMIL_VOICE_TYPER_V3__) return;
  if (!document.documentElement || !(document.documentElement instanceof HTMLElement)) return;
  window.__TAMIL_VOICE_TYPER_V3__ = true;

  const NLP = window.TamilVoiceNLP || {
    processTanglish: (text) => text || '',
    parseVoiceCommand: (text) => ({ type: 'text', text: (text || '').trim() })
  };

  // ----------------------------------------------------
  // Settings & Synced Storage State
  // ----------------------------------------------------
  const DEFAULT_SETTINGS = {
    enabled: true,
    mode: 'ta',              // 'ta' | 'en' | 'tanglish'
    tanglishFormat: 'mixed', // 'mixed' | 'roman'
    tamilDialect: 'ta-IN',   // 'ta-IN' | 'ta-SG' | 'ta-MY' | 'ta-LK'
    englishDialect: 'en-IN', // 'en-IN' | 'en-US' | 'en-GB'
    voiceCommands: true,
    autoSpace: true,
    showFloatingButton: true,
    showLiveTranscript: true,
    disabledSites: [],
    customDict: {}
  };

  let settings = { ...DEFAULT_SETTINGS };
  const CURRENT_HOST = location.hostname || 'local';

  function isSiteEnabled() {
    if (!settings.enabled) return false;
    if (Array.isArray(settings.disabledSites) && settings.disabledSites.includes(CURRENT_HOST)) {
      return false;
    }
    return true;
  }

  function safeStorageGet(callback) {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) {
      try {
        chrome.storage.sync.get(DEFAULT_SETTINGS, (items) => {
          if (chrome.runtime && chrome.runtime.lastError) {
            callback({ ...DEFAULT_SETTINGS });
            return;
          }
          callback({ ...DEFAULT_SETTINGS, ...items });
        });
        return;
      } catch (e) {}
    }
    callback({ ...DEFAULT_SETTINGS });
  }

  function saveSettingsPatch(patch) {
    settings = { ...settings, ...patch };
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) {
      try {
        chrome.storage.sync.set(patch);
      } catch (e) {}
    }
  }

  function migrateLegacyLocalStorage(loaded) {
    try {
      const legacyMode = localStorage.getItem('tamil_voice_mode');
      const legacyFmt = localStorage.getItem('tamil_voice_tanglish_format');
      const patch = {};
      if (legacyMode && ['ta', 'en', 'tanglish'].includes(legacyMode) && loaded.mode === DEFAULT_SETTINGS.mode) {
        patch.mode = legacyMode;
      }
      if (legacyFmt && ['mixed', 'roman'].includes(legacyFmt) && loaded.tanglishFormat === DEFAULT_SETTINGS.tanglishFormat) {
        patch.tanglishFormat = legacyFmt;
      }
      if (Object.keys(patch).length > 0) {
        saveSettingsPatch(patch);
      }
      localStorage.removeItem('tamil_voice_mode');
      localStorage.removeItem('tamil_voice_tanglish_format');
    } catch (e) {
      // Sandboxed origin without localStorage access; safely ignore
    }
  }

  // ----------------------------------------------------
  // Runtime State
  // ----------------------------------------------------
  let shadowHost = null;
  let shadowRoot = null;
  let capsuleEl = null;
  let micBtnEl = null;
  let modeBtnEl = null;
  let modeTextEl = null;
  let dismissBtnEl = null;
  let liveBarEl = null;
  let liveLabelEl = null;
  let liveTextEl = null;
  let liveUndoBtnEl = null;
  let langMenuEl = null;
  let toastEl = null;

  let isMenuOpen = false;
  let isCapsuleVisible = false;
  let isDismissedOnPage = false;
  let isManuallyOpened = false;
  let hideCapsuleTimer = null;
  let positionRafId = null;

  // Focused target & selection tracking (scoped per element to prevent cross-input leaks)
  let focusedEditable = null;
  let savedInputSelection = null; // { element, start, end }
  let savedRangeState = null;     // { element, range }
  let targetResizeObserver = null;
  let observedTarget = null;

  // Undo stack for spoken insertions
  const MAX_UNDO_STACK = 25;
  let undoStack = [];

  // Dragging state
  let hasCustomPosition = false;
  let isPointerDown = false;
  let isDragging = false;
  let wasDragged = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let capsuleStartX = 0;
  let capsuleStartY = 0;
  const DRAG_THRESHOLD = 5;

  // Speech recognition state machine
  let recognition = null;
  let shouldBeListening = false;
  let engineRunning = false;
  let pendingRestart = false;
  let restartTimer = null;
  let lastStartTimestamp = 0;
  let rapidRestartCount = 0;
  let sessionFinalHistory = '';
  let activeLangAtStart = '';

  // ----------------------------------------------------
  // SVG Icons
  // ----------------------------------------------------
  const ICON_MIC = `
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      <rect x="9" y="2.5" width="6" height="11.5" rx="3"></rect>
      <path d="M5 11a7 7 0 0 0 14 0"></path>
      <line x1="12" y1="18" x2="12" y2="21.5"></line>
      <line x1="8.5" y1="21.5" x2="15.5" y2="21.5"></line>
    </svg>`;

  const ICON_STOP = `
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <rect x="6" y="6" width="12" height="12" rx="2.5"></rect>
    </svg>`;

  const ICON_CHEVRON = `
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="6 9 12 15 18 9"></polyline>
    </svg>`;

  const ICON_CHECK = `
    <svg class="tvt-card-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>`;

  const ICON_UNDO = `
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M9 14L4 9l5-5"></path>
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"></path>
    </svg>`;

  // ----------------------------------------------------
  // Helpers & Mode Metadata
  // ----------------------------------------------------
  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getRecognitionLang() {
    if (settings.mode === 'en') {
      return settings.englishDialect || 'en-IN';
    }
    return settings.tamilDialect || 'ta-IN';
  }

  function getModeInfo() {
    if (settings.mode === 'en') {
      return {
        name: 'English',
        label: `English (${settings.englishDialect || 'en-IN'})`,
        placeholder: 'Listening... Speak in English...',
        title: 'English Voice Typing',
        badge: 'EN'
      };
    }
    if (settings.mode === 'tanglish') {
      const fmt = settings.tanglishFormat === 'roman' ? 'abc' : 'தமிழ்+EN';
      return {
        name: 'Tanglish',
        label: `Tanglish (${fmt})`,
        placeholder: 'Listening... தமிழ் + English கலந்து பேசுங்கள்...',
        title: `Tanglish Voice Typing (${fmt})`,
        badge: 'TG'
      };
    }
    return {
      name: 'Tamil',
      label: `தமிழ் (${settings.tamilDialect || 'ta-IN'})`,
      placeholder: 'Listening... தமிழில் பேசுங்கள்...',
      title: 'Tamil Voice Typing (முழு தமிழ்)',
      badge: 'TA'
    };
  }

  // ----------------------------------------------------
  // Editable Element Detection (Shadow DOM & Rich Editor Safe)
  // ----------------------------------------------------
  const NON_TEXT_INPUT_TYPES = new Set([
    'button', 'checkbox', 'color', 'date', 'datetime-local',
    'file', 'hidden', 'image', 'month', 'password',
    'radio', 'range', 'reset', 'submit', 'time', 'week'
  ]);

  function isOwnUiNode(node) {
    if (!node) return false;
    if (node === shadowHost) return true;
    try {
      const rootNode = node.getRootNode ? node.getRootNode() : null;
      if (rootNode && rootNode === shadowRoot) return true;
      if (shadowHost && shadowHost.contains && shadowHost.contains(node)) return true;
    } catch (e) {}
    return false;
  }

  function isTextInputElement(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    if (el.disabled || el.readOnly || el.getAttribute('aria-disabled') === 'true') return false;
    if (el.tagName === 'TEXTAREA') return true;
    if (el.tagName === 'INPUT') {
      const type = (el.getAttribute('type') || el.type || 'text').toLowerCase();
      return !NON_TEXT_INPUT_TYPES.has(type);
    }
    return false;
  }

  function resolveEditableRoot(node) {
    if (!node || isOwnUiNode(node)) return null;
    let el = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    if (!el || isOwnUiNode(el)) return null;

    if (isTextInputElement(el)) return el;

    // Check if inside a disabled/non-editable contenteditable island
    if (el.getAttribute('contenteditable') === 'false') return null;

    if (el.isContentEditable) {
      // Walk up to the outermost contenteditable container (stable bounds for ProseMirror/Lexical/Gmail)
      let current = el;
      while (current.parentElement && current.parentElement.isContentEditable) {
        current = current.parentElement;
      }
      if (current.getAttribute('aria-disabled') === 'true') return null;
      return current;
    }

    // Check closest ancestor text input (for wrappers/labels? No, only actual editable elements)
    const ceAttr = el.getAttribute('contenteditable');
    if (ceAttr === 'true' || ceAttr === '' || ceAttr === 'plaintext-only') {
      if (el.getAttribute('aria-disabled') === 'true') return null;
      return el;
    }

    return null;
  }

  function findEditableFromEvent(event) {
    if (!event) return null;
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [event.target];
    for (const item of path) {
      if (!item || item === window || item === document) continue;
      if (isOwnUiNode(item)) return null;
      const editable = resolveEditableRoot(item);
      if (editable) return editable;
    }
    return null;
  }

  function getDeepActiveElement() {
    let active = document.activeElement;
    let depth = 0;
    while (active && active.shadowRoot && active.shadowRoot.activeElement && depth < 12) {
      if (active === shadowHost) return null;
      active = active.shadowRoot.activeElement;
      depth++;
    }
    return active;
  }

  function getTargetEditable(allowFallback = false) {
    // 1. Currently focused active element takes highest priority
    const active = getDeepActiveElement();
    const activeEditable = resolveEditableRoot(active);
    if (activeEditable && activeEditable.isConnected) {
      focusedEditable = activeEditable;
      return activeEditable;
    }

    // 2. Last remembered focused editable (when clicking our floating controls or menu)
    if (focusedEditable && focusedEditable.isConnected) {
      const revalidated = resolveEditableRoot(focusedEditable);
      if (revalidated) return revalidated;
    }

    // 3. Selection anchor inside an editable element
    const sel = window.getSelection();
    if (sel && sel.anchorNode) {
      const fromSel = resolveEditableRoot(sel.anchorNode);
      if (fromSel && fromSel.isConnected) {
        focusedEditable = fromSel;
        return fromSel;
      }
    }

    // 4. Optional fallback ONLY when user explicitly invokes start via keyboard/popup without focus
    if (allowFallback) {
      const selectors = [
        '[contenteditable="true"]',
        '[contenteditable="plaintext-only"]',
        'textarea:not([disabled]):not([readonly])',
        'input[type="text"]:not([disabled]):not([readonly])',
        'input[type="search"]:not([disabled]):not([readonly])',
        'input:not([type]):not([disabled]):not([readonly])'
      ];
      for (const s of selectors) {
        const list = document.querySelectorAll(s);
        for (const el of list) {
          const root = resolveEditableRoot(el);
          if (root && isElementVisibleInViewport(root)) {
            focusedEditable = root;
            return root;
          }
        }
      }
    }

    return null;
  }

  function isElementVisibleInViewport(el) {
    if (!el || !el.isConnected) return false;
    const rect = el.getBoundingClientRect();
    if (rect.width < 8 || rect.height < 8) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) {
      return false;
    }
    return (
      rect.bottom > 0 &&
      rect.top < window.innerHeight &&
      rect.right > 0 &&
      rect.left < window.innerWidth
    );
  }

  // ----------------------------------------------------
  // Shadow DOM UI Construction & Styling
  // ----------------------------------------------------
  function injectShadowStyles(root, onReady) {
    const cssUrl = (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL)
      ? chrome.runtime.getURL('styles.css')
      : null;

    if (!cssUrl) {
      if (onReady) onReady();
      return;
    }

    // Fetch + adoptedStyleSheets bypasses host page CSP cleanly
    fetch(cssUrl)
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error('CSS fetch failed'))))
      .then((cssText) => {
        if ('adoptedStyleSheets' in root && typeof CSSStyleSheet !== 'undefined') {
          const sheet = new CSSStyleSheet();
          sheet.replaceSync(cssText);
          root.adoptedStyleSheets = [sheet];
        } else {
          const styleEl = document.createElement('style');
          styleEl.textContent = cssText;
          root.appendChild(styleEl);
        }
        if (onReady) onReady();
      })
      .catch(() => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = cssUrl;
        link.onload = () => { if (onReady) onReady(); };
        link.onerror = () => { if (onReady) onReady(); };
        root.appendChild(link);
      });
  }

  function ensureUiMounted() {
    if (shadowHost && shadowHost.isConnected) return;

    shadowHost = document.createElement('div');
    shadowHost.id = 'tamil-voice-typer-host';
    shadowHost.setAttribute('data-tvt-extension', 'true');
    shadowHost.style.cssText = 'position:fixed!important;inset:0!important;z-index:2147483647!important;pointer-events:none!important;margin:0!important;padding:0!important;border:0!important;background:transparent!important;visibility:hidden!important;';

    shadowRoot = shadowHost.attachShadow({ mode: 'open' });
    injectShadowStyles(shadowRoot, () => {
      if (shadowHost) {
        shadowHost.style.setProperty('visibility', 'visible', 'important');
        schedulePositionUpdate();
      }
    });

    buildCapsule();
    buildLiveBar();
    buildLanguageMenu();
    buildToast();

    document.documentElement.appendChild(shadowHost);
    refreshModeUi();
    updateQuickToggleUi();
  }

  function buildCapsule() {
    capsuleEl = document.createElement('div');
    capsuleEl.id = 'tvt-capsule';
    capsuleEl.innerHTML = `
      <button type="button" id="tvt-mic-btn" aria-label="Start voice typing">${ICON_MIC}</button>
      <button type="button" id="tvt-mode-btn" aria-haspopup="dialog" aria-expanded="false" title="Switch language & options">
        <span id="tvt-mode-text">TA</span>
        ${ICON_CHEVRON}
      </button>
      <button type="button" id="tvt-dismiss-btn" title="Close (reopen anytime via extension icon)" aria-label="Close floating voice button">×</button>
    `;

    micBtnEl = capsuleEl.querySelector('#tvt-mic-btn');
    modeBtnEl = capsuleEl.querySelector('#tvt-mode-btn');
    modeTextEl = capsuleEl.querySelector('#tvt-mode-text');
    dismissBtnEl = capsuleEl.querySelector('#tvt-dismiss-btn');

    // Never steal focus from the user's active input box
    capsuleEl.addEventListener('mousedown', (e) => {
      e.preventDefault();
    });

    // 1-Click Mic Start/Stop
    micBtnEl.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (wasDragged) return;
      if (shouldBeListening || engineRunning) {
        stopListening();
      } else {
        hideLanguageMenu();
        startListening(settings.mode);
      }
    });

    // Mode pill toggles Language Menu
    modeBtnEl.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (wasDragged) return;
      toggleLanguageMenu();
    });

    // Right-click anywhere on capsule opens language menu
    capsuleEl.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleLanguageMenu();
    });

    // Close button closes the floating widget on this page until reopened via extension icon
    dismissBtnEl.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeCapsuleOnPage(true);
    });

    setupDraggable(capsuleEl);
    shadowRoot.appendChild(capsuleEl);
  }

  function buildLiveBar() {
    liveBarEl = document.createElement('div');
    liveBarEl.id = 'tvt-live-bar';
    liveBarEl.setAttribute('role', 'status');
    liveBarEl.setAttribute('aria-live', 'polite');

    liveBarEl.innerHTML = `
      <div class="tvt-wave" aria-hidden="true">
        <div class="tvt-wave-bar"></div>
        <div class="tvt-wave-bar"></div>
        <div class="tvt-wave-bar"></div>
        <div class="tvt-wave-bar"></div>
      </div>
      <div class="tvt-live-body">
        <div class="tvt-live-top">
          <span id="tvt-live-label">தமிழ்</span>
        </div>
        <div id="tvt-live-text">
          <span class="tvt-placeholder">Listening...</span>
        </div>
      </div>
      <div class="tvt-live-actions">
        <button type="button" id="tvt-live-undo" class="tvt-live-btn" title="Undo last dictated phrase" aria-label="Undo last phrase" disabled>${ICON_UNDO}</button>
        <button type="button" id="tvt-live-stop" class="tvt-live-btn btn-stop" title="Stop listening" aria-label="Stop listening">${ICON_STOP}</button>
      </div>
    `;

    liveLabelEl = liveBarEl.querySelector('#tvt-live-label');
    liveTextEl = liveBarEl.querySelector('#tvt-live-text');
    liveUndoBtnEl = liveBarEl.querySelector('#tvt-live-undo');
    const liveStopBtn = liveBarEl.querySelector('#tvt-live-stop');

    liveBarEl.addEventListener('mousedown', (e) => {
      e.preventDefault();
    });

    liveUndoBtnEl.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      undoLastInsertion();
    });

    liveStopBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      stopListening();
    });

    shadowRoot.appendChild(liveBarEl);
  }

  function buildLanguageMenu() {
    langMenuEl = document.createElement('div');
    langMenuEl.id = 'tvt-lang-menu';
    langMenuEl.setAttribute('role', 'dialog');
    langMenuEl.setAttribute('aria-label', 'Voice typing language options');

    langMenuEl.innerHTML = `
      <div class="tvt-menu-header">
        <div class="tvt-menu-title">
          ${ICON_MIC}
          <span>Voice Language Mode</span>
        </div>
        <button type="button" class="tvt-menu-close" title="Close (Esc)" aria-label="Close">✕</button>
      </div>
      <div class="tvt-menu-options">
        <div class="tvt-lang-card card-ta" data-mode="ta" tabindex="0">
          <div class="tvt-card-icon tvt-icon-ta">அ</div>
          <div class="tvt-card-body">
            <div class="tvt-card-title">
              <span>தமிழ் (Tamil)</span>
              <span class="tvt-key-badge">1</span>
            </div>
            <div class="tvt-card-desc">முழுவதும் தமிழ் (Full Tamil script)</div>
          </div>
          ${ICON_CHECK}
        </div>

        <div class="tvt-lang-card card-en" data-mode="en" tabindex="0">
          <div class="tvt-card-icon tvt-icon-en">EN</div>
          <div class="tvt-card-body">
            <div class="tvt-card-title">
              <span>English</span>
              <span class="tvt-key-badge">2</span>
            </div>
            <div class="tvt-card-desc">Full English speech typing</div>
          </div>
          ${ICON_CHECK}
        </div>

        <div class="tvt-lang-card card-tanglish" data-mode="tanglish" tabindex="0">
          <div class="tvt-card-icon tvt-icon-tanglish">த+E</div>
          <div class="tvt-card-body">
            <div class="tvt-card-title">
              <span>Tanglish (தங்கிலீஷ்)</span>
              <span class="tvt-key-badge">3</span>
            </div>
            <div class="tvt-card-desc">தமிழ் + English கலந்து (Smart Mixed)</div>
            <div class="tvt-subformat">
              <span class="tvt-subformat-label">Format:</span>
              <div class="tvt-pills">
                <button type="button" class="tvt-pill" data-format="mixed" title="தமிழ் + English Words">தமிழ் + EN</button>
                <button type="button" class="tvt-pill" data-format="roman" title="Romanized Latin Alphabet">abc Roman</button>
              </div>
            </div>
          </div>
          ${ICON_CHECK}
        </div>
      </div>

      <div class="tvt-quick-toggles">
        <button type="button" class="tvt-toggle-chip" id="tvt-toggle-cmd" title="Speak punctuation & commands (full stop, comma, new line, undo)">
          <span class="tvt-dot"></span>
          <span>Voice Cmds</span>
        </button>
        <button type="button" class="tvt-toggle-chip" id="tvt-toggle-space" title="Automatically insert a space between spoken phrases">
          <span class="tvt-dot"></span>
          <span>Auto-Space</span>
        </button>
      </div>

      <div class="tvt-menu-footer">
        <span id="tvt-snap-hint">Keys: [1] [2] [3] · [Esc]</span>
        <button type="button" class="tvt-footer-link" id="tvt-disable-site-btn">Disable on site</button>
      </div>
    `;

    // Never steal focus from input
    langMenuEl.addEventListener('mousedown', (e) => {
      e.preventDefault();
    });

    langMenuEl.querySelector('.tvt-menu-close').addEventListener('click', (e) => {
      e.stopPropagation();
      hideLanguageMenu();
    });

    langMenuEl.querySelectorAll('.tvt-lang-card').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.tvt-pill')) return;
        const mode = card.getAttribute('data-mode');
        selectLanguage(mode, true);
      });

      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const mode = card.getAttribute('data-mode');
          selectLanguage(mode, true);
        }
      });
    });

    langMenuEl.querySelectorAll('.tvt-pill').forEach((pill) => {
      pill.addEventListener('click', (e) => {
        e.stopPropagation();
        const fmt = pill.getAttribute('data-format');
        saveSettingsPatch({ tanglishFormat: fmt });
        selectLanguage('tanglish', true);
      });
    });

    langMenuEl.querySelector('#tvt-toggle-cmd').addEventListener('click', (e) => {
      e.stopPropagation();
      const next = !settings.voiceCommands;
      saveSettingsPatch({ voiceCommands: next });
      updateQuickToggleUi();
      showToast(next ? '✨ Voice commands enabled (full stop, comma, new line, undo)' : 'Voice commands paused', 'info', 2400);
    });

    langMenuEl.querySelector('#tvt-toggle-space').addEventListener('click', (e) => {
      e.stopPropagation();
      const next = !settings.autoSpace;
      saveSettingsPatch({ autoSpace: next });
      updateQuickToggleUi();
      showToast(next ? 'Auto-spacing enabled' : 'Auto-spacing disabled', 'info', 2000);
    });

    langMenuEl.querySelector('#tvt-disable-site-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      const nextList = Array.from(new Set([...(settings.disabledSites || []), CURRENT_HOST]));
      saveSettingsPatch({ disabledSites: nextList });
      stopListening();
      hideLanguageMenu();
      hideCapsule();
      showToast(`🔇 Disabled on <b>${escapeHtml(CURRENT_HOST)}</b>. Re-enable anytime from the toolbar icon.`, 'info', 4000);
    });

    shadowRoot.appendChild(langMenuEl);
  }

  function buildToast() {
    toastEl = document.createElement('div');
    toastEl.id = 'tvt-toast';
    toastEl.setAttribute('role', 'alert');
    toastEl.addEventListener('click', () => {
      hideToast();
    });
    shadowRoot.appendChild(toastEl);
  }

  // ----------------------------------------------------
  // Toast Notifications
  // ----------------------------------------------------
  let toastTimer = null;

  function showToast(htmlMessage, variant = 'info', duration = 4200) {
    ensureUiMounted();
    if (!toastEl) return;

    toastEl.className = '';
    if (variant === 'error') toastEl.classList.add('toast-error');
    else if (variant === 'success') toastEl.classList.add('toast-success');

    toastEl.innerHTML = htmlMessage;
    // Force reflow for clean animation if re-triggered
    void toastEl.offsetWidth;
    toastEl.classList.add('is-visible');

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, duration);
  }

  function hideToast() {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    if (toastEl) {
      toastEl.classList.remove('is-visible');
    }
  }

  // ----------------------------------------------------
  // UI State Synchronization & Positioning
  // ----------------------------------------------------
  function refreshModeUi() {
    if (!capsuleEl) return;
    const info = getModeInfo();

    capsuleEl.classList.remove('mode-ta', 'mode-en', 'mode-tanglish');
    capsuleEl.classList.add(`mode-${settings.mode}`);

    if (modeTextEl) modeTextEl.textContent = info.badge;
    if (micBtnEl) {
      micBtnEl.innerHTML = shouldBeListening ? ICON_STOP : ICON_MIC;
      micBtnEl.title = shouldBeListening
        ? `Stop ${info.name} voice typing (Ctrl+Shift+Y)`
        : `Start ${info.name} voice typing (1-click or Ctrl+Shift+Y)\nDrag capsule to move · Double-click mode badge to snap back`;
      micBtnEl.setAttribute('aria-label', shouldBeListening ? `Stop ${info.name} voice typing` : `Start ${info.name} voice typing`);
    }

    if (liveBarEl) {
      liveBarEl.classList.remove('mode-ta', 'mode-en', 'mode-tanglish');
      liveBarEl.classList.add(`mode-${settings.mode}`);
    }
    if (liveLabelEl) {
      liveLabelEl.textContent = info.label;
    }

    if (langMenuEl) {
      langMenuEl.querySelectorAll('.tvt-lang-card').forEach((card) => {
        card.classList.toggle('is-active', card.getAttribute('data-mode') === settings.mode);
      });
      langMenuEl.querySelectorAll('.tvt-pill').forEach((pill) => {
        pill.classList.toggle('is-active', pill.getAttribute('data-format') === settings.tanglishFormat);
      });
    }
  }

  function updateQuickToggleUi() {
    if (!langMenuEl) return;
    const cmdBtn = langMenuEl.querySelector('#tvt-toggle-cmd');
    const spaceBtn = langMenuEl.querySelector('#tvt-toggle-space');
    if (cmdBtn) cmdBtn.classList.toggle('is-on', !!settings.voiceCommands);
    if (spaceBtn) spaceBtn.classList.toggle('is-on', !!settings.autoSpace);
  }

  function updateUndoButtonUi() {
    if (!liveUndoBtnEl) return;
    liveUndoBtnEl.disabled = undoStack.length === 0;
  }

  function updateLiveTranscriptUi(finalAddition, interimText) {
    if (!liveTextEl) return;
    const info = getModeInfo();
    if (liveLabelEl) liveLabelEl.textContent = info.label;

    if (finalAddition) {
      sessionFinalHistory = sessionFinalHistory
        ? `${sessionFinalHistory} ${finalAddition}`.trim()
        : finalAddition.trim();
      if (sessionFinalHistory.length > 140) {
        sessionFinalHistory = sessionFinalHistory.slice(-140);
      }
    }

    if (!sessionFinalHistory && !interimText) {
      liveTextEl.innerHTML = `<span class="tvt-placeholder">${escapeHtml(info.placeholder)}</span>`;
    } else {
      let html = '';
      if (sessionFinalHistory) {
        const displayFinal = sessionFinalHistory.length > 56
          ? '…' + sessionFinalHistory.slice(-56)
          : sessionFinalHistory;
        html += `<span class="tvt-final">${escapeHtml(displayFinal)}</span>`;
      }
      if (interimText) {
        html += `${sessionFinalHistory ? ' ' : ''}<span class="tvt-interim">${escapeHtml(interimText)}</span>`;
      }
      liveTextEl.innerHTML = html;
    }

    positionLiveBar();
  }

  function setListeningUi(listening, resetTranscript = false) {
    ensureUiMounted();
    if (capsuleEl) {
      capsuleEl.classList.toggle('is-listening', listening);
    }
    refreshModeUi();
    updateUndoButtonUi();

    if (listening) {
      showCapsule();
      if (resetTranscript) {
        sessionFinalHistory = '';
      }
      if (liveBarEl && settings.showLiveTranscript) {
        updateLiveTranscriptUi('', '');
        liveBarEl.classList.add('is-visible');
        requestAnimationFrame(positionLiveBar);
      }
    } else if (liveBarEl) {
      liveBarEl.classList.remove('is-visible');
    }
  }

  function showCapsule(forceShow = false) {
    if (!isSiteEnabled()) return;
    if (!forceShow && isDismissedOnPage) return;
    if (!forceShow && !settings.showFloatingButton && !shouldBeListening && !isManuallyOpened) return;
    ensureUiMounted();
    if (hideCapsuleTimer) {
      clearTimeout(hideCapsuleTimer);
      hideCapsuleTimer = null;
    }
    isCapsuleVisible = true;
    capsuleEl.classList.add('is-visible');
    positionCapsule();
  }

  function hideCapsule() {
    isCapsuleVisible = false;
    if (capsuleEl) capsuleEl.classList.remove('is-visible');
    if (liveBarEl && !shouldBeListening) liveBarEl.classList.remove('is-visible');
    hideLanguageMenu();
  }

  function closeCapsuleOnPage(notify = false) {
    isDismissedOnPage = true;
    isManuallyOpened = false;
    hasCustomPosition = false;
    if (shouldBeListening || engineRunning) {
      stopListening();
    }
    hideLanguageMenu();
    hideCapsule();
    if (notify) {
      showToast('✕ Floating mic closed. Click the <b>extension icon</b> in the toolbar to open it again.', 'info', 3400);
    }
  }

  function reopenCapsuleOnPage() {
    if (!isSiteEnabled()) return false;
    isDismissedOnPage = false;
    isManuallyOpened = true;
    const target = getTargetEditable(true);
    if (target) {
      focusedEditable = target;
      observeTargetResize(target);
      snapshotSelection(target);
    }
    showCapsule(true);
    return true;
  }

  function scheduleHideCapsule() {
    if (hideCapsuleTimer) clearTimeout(hideCapsuleTimer);
    hideCapsuleTimer = setTimeout(() => {
      if (shouldBeListening || isMenuOpen || isDragging || isManuallyOpened) return;
      const active = resolveEditableRoot(getDeepActiveElement());
      if (!active) {
        hideCapsule();
      }
    }, 220);
  }

  function positionCapsule() {
    if (!capsuleEl || !isCapsuleVisible) return;

    const capW = capsuleEl.offsetWidth || 102;
    const capH = capsuleEl.offsetHeight || 36;

    if (hasCustomPosition) {
      const rect = capsuleEl.getBoundingClientRect();
      const clampedX = Math.max(6, Math.min(window.innerWidth - capW - 6, rect.left));
      const clampedY = Math.max(6, Math.min(window.innerHeight - capH - 6, rect.top));
      capsuleEl.style.left = `${clampedX}px`;
      capsuleEl.style.top = `${clampedY}px`;
      positionLiveBar();
      positionLanguageMenu();
      return;
    }

    const target = focusedEditable && focusedEditable.isConnected ? focusedEditable : null;
    if (!target) {
      if (shouldBeListening || isManuallyOpened) {
        capsuleEl.style.left = `${Math.max(12, window.innerWidth - capW - 24)}px`;
        capsuleEl.style.top = `${Math.max(12, window.innerHeight - capH - 24)}px`;
        positionLiveBar();
        positionLanguageMenu();
      }
      return;
    }

    const bounds = target.getBoundingClientRect();
    if (bounds.width === 0 && bounds.height === 0) {
      if (shouldBeListening || isManuallyOpened) {
        capsuleEl.style.left = `${Math.max(12, window.innerWidth - capW - 24)}px`;
        capsuleEl.style.top = `${Math.max(12, window.innerHeight - capH - 24)}px`;
        positionLiveBar();
        positionLanguageMenu();
      } else {
        hideCapsule();
      }
      return;
    }

    // If scrolled completely offscreen and not listening/pinned, hide until scrolled back
    const offscreen = bounds.bottom < -10 || bounds.top > window.innerHeight + 10 || bounds.right < -10 || bounds.left > window.innerWidth + 10;
    if (offscreen) {
      if (shouldBeListening || isManuallyOpened) {
        capsuleEl.style.left = `${Math.max(12, window.innerWidth - capW - 24)}px`;
        capsuleEl.style.top = `${Math.max(12, window.innerHeight - capH - 24)}px`;
        capsuleEl.classList.add('is-visible');
        positionLiveBar();
        positionLanguageMenu();
      } else {
        capsuleEl.classList.remove('is-visible');
      }
      return;
    }
    capsuleEl.classList.add('is-visible');

    // Place snugly near top-right or right-inside of large inputs, or right-beside compact inputs
    let left;
    let top;

    if (bounds.height > 72) {
      // Multi-line textarea / prompt editor: anchor near bottom-right or top-right corner inside/just outside
      left = Math.min(window.innerWidth - capW - 8, bounds.right - capW - 8);
      top = Math.min(window.innerHeight - capH - 8, bounds.bottom - capH - 8);
      if (left < bounds.left + 8) left = bounds.right + 8;
    } else {
      // Single-line input: place just to the right if room, else snug inside right edge
      if (bounds.right + capW + 14 <= window.innerWidth) {
        left = bounds.right + 8;
      } else {
        left = bounds.right - capW - 6;
      }
      top = bounds.top + (bounds.height - capH) / 2;
    }

    left = Math.max(6, Math.min(window.innerWidth - capW - 6, left));
    top = Math.max(6, Math.min(window.innerHeight - capH - 6, top));

    capsuleEl.style.left = `${left}px`;
    capsuleEl.style.top = `${top}px`;

    positionLiveBar();
    positionLanguageMenu();
  }

  function positionLiveBar() {
    if (!liveBarEl || !liveBarEl.classList.contains('is-visible') || !capsuleEl) return;
    const capRect = capsuleEl.getBoundingClientRect();
    const barW = liveBarEl.offsetWidth || 280;
    const barH = liveBarEl.offsetHeight || 48;

    let left;
    let top = capRect.top + (capRect.height - barH) / 2;

    if (capRect.left - barW - 10 >= 8) {
      left = capRect.left - barW - 10;
    } else if (capRect.right + barW + 10 <= window.innerWidth - 8) {
      left = capRect.right + 10;
    } else {
      left = Math.max(8, Math.min(window.innerWidth - barW - 8, capRect.left + capRect.width / 2 - barW / 2));
      top = capRect.top - barH - 10 >= 8 ? capRect.top - barH - 10 : capRect.bottom + 10;
    }

    top = Math.max(8, Math.min(window.innerHeight - barH - 8, top));
    liveBarEl.style.left = `${left}px`;
    liveBarEl.style.top = `${top}px`;
  }

  function positionLanguageMenu() {
    if (!langMenuEl || !isMenuOpen || !capsuleEl) return;
    const capRect = capsuleEl.getBoundingClientRect();
    const menuW = langMenuEl.offsetWidth || 304;
    const menuH = langMenuEl.offsetHeight || 310;

    let left;
    if (capRect.left > window.innerWidth / 2) {
      left = capRect.left - menuW - 10;
    } else {
      left = capRect.right + 10;
    }

    if (left < 10 || left + menuW > window.innerWidth - 10) {
      left = Math.max(10, Math.min(window.innerWidth - menuW - 10, capRect.right - menuW));
    }

    let top = capRect.bottom + 8;
    if (top + menuH > window.innerHeight - 10) {
      top = capRect.top - menuH - 8;
    }
    top = Math.max(10, Math.min(window.innerHeight - menuH - 10, top));

    langMenuEl.style.left = `${left}px`;
    langMenuEl.style.top = `${top}px`;
  }

  function schedulePositionUpdate() {
    if (!isCapsuleVisible && !isMenuOpen && !shouldBeListening) return;
    if (positionRafId) return;
    positionRafId = requestAnimationFrame(() => {
      positionRafId = null;
      positionCapsule();
    });
  }

  function showLanguageMenu() {
    ensureUiMounted();
    refreshModeUi();
    updateQuickToggleUi();
    isMenuOpen = true;
    langMenuEl.classList.add('is-visible');
    if (capsuleEl) capsuleEl.classList.add('menu-open');
    if (modeBtnEl) modeBtnEl.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(positionLanguageMenu);
  }

  function hideLanguageMenu() {
    isMenuOpen = false;
    if (langMenuEl) langMenuEl.classList.remove('is-visible');
    if (capsuleEl) capsuleEl.classList.remove('menu-open');
    if (modeBtnEl) modeBtnEl.setAttribute('aria-expanded', 'false');
  }

  function toggleLanguageMenu() {
    if (isMenuOpen) hideLanguageMenu();
    else showLanguageMenu();
  }

  function selectLanguage(mode, startOrContinue = true) {
    if (!['ta', 'en', 'tanglish'].includes(mode)) return;
    const prevLang = getRecognitionLang();
    saveSettingsPatch({ mode });
    refreshModeUi();
    hideLanguageMenu();

    const nextLang = getRecognitionLang();

    if (shouldBeListening || engineRunning) {
      if (prevLang !== nextLang) {
        // Seamlessly switch recognition language via clean state machine restart
        pendingRestart = true;
        try {
          recognition.stop();
        } catch (e) {
          pendingRestart = false;
          startRecognitionEngine();
        }
      } else {
        // Instant 0ms switch (e.g., ta <-> tanglish shares ta-IN!)
        updateLiveTranscriptUi('', '');
      }
      const info = getModeInfo();
      showToast(`🌐 Switched to <b>${escapeHtml(info.label)}</b>`, 'info', 2000);
    } else if (startOrContinue) {
      startListening(mode);
    }
  }

  function cycleLanguageMode() {
    const order = ['ta', 'tanglish', 'en'];
    const idx = order.indexOf(settings.mode);
    const next = order[(idx + 1) % order.length];
    selectLanguage(next, shouldBeListening);
    if (!shouldBeListening) {
      const info = getModeInfo();
      showToast(`🌐 Language mode: <b>${escapeHtml(info.label)}</b>`, 'info', 2200);
    }
  }

  // ----------------------------------------------------
  // Draggable Capsule Behavior
  // ----------------------------------------------------
  function setupDraggable(el) {
    let dragPointerId = null;
    let hasPointerCapture = false;

    el.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      if (event.target && event.target.closest && event.target.closest('#tvt-dismiss-btn')) return;

      isPointerDown = true;
      isDragging = false;
      dragPointerId = event.pointerId;
      hasPointerCapture = false;
      dragStartX = event.clientX;
      dragStartY = event.clientY;

      const rect = el.getBoundingClientRect();
      capsuleStartX = rect.left;
      capsuleStartY = rect.top;
    });

    const onPointerMove = (event) => {
      if (!isPointerDown || event.pointerId !== dragPointerId) return;

      const dx = event.clientX - dragStartX;
      const dy = event.clientY - dragStartY;

      if (!isDragging && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
        isDragging = true;
        hasCustomPosition = true;
        el.classList.add('is-dragging');
        try {
          el.setPointerCapture(event.pointerId);
          hasPointerCapture = true;
        } catch (e) {}
      }

      if (isDragging) {
        const w = el.offsetWidth || 102;
        const h = el.offsetHeight || 36;
        const newX = Math.max(6, Math.min(window.innerWidth - w - 6, capsuleStartX + dx));
        const newY = Math.max(6, Math.min(window.innerHeight - h - 6, capsuleStartY + dy));

        el.style.left = `${newX}px`;
        el.style.top = `${newY}px`;
        positionLiveBar();
        positionLanguageMenu();
      }
    };

    const endDrag = (event) => {
      if (!isPointerDown || event.pointerId !== dragPointerId) return;
      isPointerDown = false;
      dragPointerId = null;
      el.classList.remove('is-dragging');

      if (hasPointerCapture) {
        hasPointerCapture = false;
        try {
          el.releasePointerCapture(event.pointerId);
        } catch (e) {}
      }

      if (isDragging) {
        wasDragged = true;
        isDragging = false;
        setTimeout(() => {
          wasDragged = false;
        }, 120);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    // Double-click mode pill snaps dragged capsule back to active input
    modeBtnEl.addEventListener('dblclick', (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (hasCustomPosition) {
        hasCustomPosition = false;
        hideLanguageMenu();
        positionCapsule();
        showToast('📌 Floating mic snapped back to input', 'info', 2000);
      }
    });
  }

  // ----------------------------------------------------
  // Selection & Cursor Tracking (Scoped Per Element)
  // ----------------------------------------------------
  function observeTargetResize(el) {
    if (observedTarget === el) return;
    if (targetResizeObserver) {
      targetResizeObserver.disconnect();
    }
    observedTarget = el;
    if (el && typeof ResizeObserver !== 'undefined') {
      targetResizeObserver = new ResizeObserver(() => {
        schedulePositionUpdate();
      });
      try {
        targetResizeObserver.observe(el);
      } catch (e) {}
    }
  }

  function snapshotSelection(target) {
    if (!target || !target.isConnected) return;
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
      try {
        if (typeof target.selectionStart === 'number') {
          savedInputSelection = {
            element: target,
            start: target.selectionStart,
            end: target.selectionEnd
          };
        }
      } catch (e) {
        // Input types without selectionStart support
      }
    } else if (target.isContentEditable) {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && target.contains(sel.anchorNode)) {
        try {
          savedRangeState = {
            element: target,
            range: sel.getRangeAt(0).cloneRange()
          };
        } catch (e) {}
      }
    }
  }

  function handleEditableActivity(event) {
    if (!isSiteEnabled()) return;
    const editable = findEditableFromEvent(event);
    if (!editable) return;

    if (editable !== focusedEditable) {
      focusedEditable = editable;
      observeTargetResize(editable);
    }

    snapshotSelection(editable);

    if (!isDismissedOnPage) {
      showCapsule();
    }
  }

  function getPrecedingChar(target) {
    if (!target) return '';

    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
      let start = null;
      try {
        start = target.selectionStart;
      } catch (e) {}
      if (start === null) start = (target.value || '').length;
      return start > 0 ? (target.value || '').slice(start - 1, start) : '';
    }

    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && target.contains(sel.anchorNode)) {
      const range = sel.getRangeAt(0);
      const node = range.startContainer;
      const offset = range.startOffset;

      if (node.nodeType === Node.TEXT_NODE) {
        if (offset > 0) return node.textContent.slice(offset - 1, offset);
        let prev = node.previousSibling;
        while (prev) {
          if (prev.textContent && prev.textContent.length > 0) {
            return prev.textContent.slice(-1);
          }
          prev = prev.previousSibling;
        }
      } else if (node.nodeType === Node.ELEMENT_NODE && offset > 0) {
        const prevChild = node.childNodes[offset - 1];
        if (prevChild && prevChild.textContent && prevChild.textContent.length > 0) {
          return prevChild.textContent.slice(-1);
        }
      }
    }

    return '';
  }

  function shouldCapitalizeStart(target) {
    if (!target) return true;
    const prev = getPrecedingChar(target);
    if (!prev) return true;
    if (/[.!?\n]/.test(prev)) return true;

    // Look 2 characters back in case prev is whitespace after sentence-ending punctuation
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
      try {
        const start = target.selectionStart ?? (target.value || '').length;
        const before = (target.value || '').slice(0, start).trimEnd();
        return before.length === 0 || /[.!?\n]$/.test(before);
      } catch (e) {}
    } else {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && target.contains(sel.anchorNode)) {
        const range = sel.getRangeAt(0);
        if (range.startContainer.nodeType === Node.TEXT_NODE) {
          const before = range.startContainer.textContent.slice(0, range.startOffset).trimEnd();
          if (before.length > 0) return /[.!?\n]$/.test(before);
        }
      }
      const text = (target.innerText || target.textContent || '').trim();
      return text.length === 0 || /[.!?\n]$/.test(text);
    }

    return false;
  }

  // ----------------------------------------------------
  // Reliable Text Insertion & Undo Engine
  // ----------------------------------------------------
  function computeFormattedInsert(target, rawText) {
    // Preserve intentional newlines from voice commands, trim outer spaces otherwise
    let text = rawText;
    if (text !== '\n' && text !== '\n\n') {
      text = text.replace(/^[ \t]+|[ \t]+$/g, '');
    }
    if (!text) return '';

    if (settings.autoSpace) {
      const startsWithNoSpaceChar = /^[\s.,?!;:)\]}\n]/.test(text);
      if (!startsWithNoSpaceChar) {
        const prevChar = getPrecedingChar(target);
        if (prevChar && !/[\s(\[{"'\n]/.test(prevChar)) {
          text = ' ' + text;
        }
      }
    }

    return text;
  }

  function setNativeInputValue(target, newValue) {
    const proto = target instanceof HTMLTextAreaElement
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
      || Object.getOwnPropertyDescriptor(Object.getPrototypeOf(target), 'value')?.set;
    if (setter) {
      setter.call(target, newValue);
    } else {
      target.value = newValue;
    }
  }

  function pushUndoEntry(entry) {
    undoStack.push(entry);
    if (undoStack.length > MAX_UNDO_STACK) {
      undoStack.shift();
    }
    updateUndoButtonUi();
  }

  function insertTextAtCursor(rawText) {
    if (!rawText) return false;
    const target = getTargetEditable(false);

    if (!target) {
      navigator.clipboard?.writeText?.(rawText).catch(() => {});
      showToast(`🗣️ Recognized: <b>${escapeHtml(rawText)}</b><br><small>Copied to clipboard — click a text field and press Ctrl+V</small>`, 'info', 4800);
      return false;
    }

    const wasFocused = getDeepActiveElement() === target;
    if (!wasFocused) {
      try {
        target.focus({ preventScroll: true });
      } catch (e) {
        target.focus();
      }
    }

    // 1. Standard <input> and <textarea> (checked FIRST, even if role="textbox")
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
      const prevValue = target.value || '';
      let start = null;
      let end = null;

      try {
        start = target.selectionStart;
        end = target.selectionEnd;
      } catch (e) {}

      // Restore saved selection ONLY if focus had left this exact element
      if (!wasFocused && savedInputSelection && savedInputSelection.element === target) {
        start = savedInputSelection.start;
        end = savedInputSelection.end;
        try {
          target.setSelectionRange(start, end);
        } catch (e) {}
      }

      if (start === null || start === undefined) {
        start = prevValue.length;
        end = prevValue.length;
      }

      const textToInsert = computeFormattedInsert(target, rawText);
      if (!textToInsert) return false;

      let execApplied = false;
      try {
        const ok = document.execCommand('insertText', false, textToInsert);
        const replacedIdentical = start !== end && prevValue.slice(start, end) === textToInsert;
        execApplied = ok && (target.value !== prevValue || replacedIdentical);
      } catch (e) {
        execApplied = false;
      }

      if (!execApplied) {
        const newValue = prevValue.slice(0, start) + textToInsert + prevValue.slice(end);
        setNativeInputValue(target, newValue);
        const newPos = start + textToInsert.length;
        try {
          target.setSelectionRange(newPos, newPos);
        } catch (e) {}

        // Dispatch a single standards-compliant InputEvent only when manual fallback ran
        target.dispatchEvent(new InputEvent('input', {
          bubbles: true,
          cancelable: false,
          inputType: 'insertText',
          data: textToInsert
        }));
      }

      snapshotSelection(target);
      pushUndoEntry({
        target,
        isInput: true,
        insertedText: textToInsert,
        prevValue,
        prevStart: start,
        prevEnd: end
      });
      return true;
    }

    // 2. ContentEditable editors (ChatGPT, Gemini, Claude, Gmail, Notion, WhatsApp, Lexical, Slate, ProseMirror)
    if (target.isContentEditable) {
      const sel = window.getSelection();

      // Restore selection ONLY if current selection is not already inside target
      if (sel && (sel.rangeCount === 0 || !target.contains(sel.anchorNode))) {
        if (savedRangeState && savedRangeState.element === target && target.contains(savedRangeState.range.startContainer)) {
          try {
            sel.removeAllRanges();
            sel.addRange(savedRangeState.range.cloneRange());
          } catch (e) {}
        }
      }

      // If still no valid selection inside target, collapse at the end
      if (sel && (sel.rangeCount === 0 || !target.contains(sel.anchorNode))) {
        try {
          const endRange = document.createRange();
          endRange.selectNodeContents(target);
          endRange.collapse(false);
          sel.removeAllRanges();
          sel.addRange(endRange);
        } catch (e) {}
      }

      const textToInsert = computeFormattedInsert(target, rawText);
      if (!textToInsert) return false;

      let inserted = false;

      // Primary: execCommand('insertText') — triggers native beforeinput/input & undo stack
      try {
        inserted = document.execCommand('insertText', false, textToInsert);
      } catch (e) {
        inserted = false;
      }

      // Secondary fallback: Clipboard paste event for editors that intercept paste cleanly
      if (!inserted && typeof DataTransfer !== 'undefined' && typeof ClipboardEvent !== 'undefined') {
        try {
          const dt = new DataTransfer();
          dt.setData('text/plain', textToInsert);
          const pasteEvt = new ClipboardEvent('paste', {
            bubbles: true,
            cancelable: true,
            clipboardData: dt
          });
          // If the editor handled the paste event, it calls preventDefault()
          inserted = !target.dispatchEvent(pasteEvt);
        } catch (e) {
          inserted = false;
        }
      }

      // Tertiary fallback: direct Range DOM mutation + single InputEvent
      if (!inserted && sel && sel.rangeCount > 0) {
        try {
          const range = sel.getRangeAt(0);
          range.deleteContents();
          const textNode = document.createTextNode(textToInsert);
          range.insertNode(textNode);
          range.setStartAfter(textNode);
          range.setEndAfter(textNode);
          sel.removeAllRanges();
          sel.addRange(range);
          inserted = true;

          target.dispatchEvent(new InputEvent('input', {
            bubbles: true,
            cancelable: false,
            inputType: 'insertText',
            data: textToInsert
          }));
        } catch (e) {}
      }

      if (inserted) {
        snapshotSelection(target);
        pushUndoEntry({
          target,
          isInput: false,
          insertedText: textToInsert
        });
      }

      return inserted;
    }

    return false;
  }

  function undoLastInsertion() {
    if (undoStack.length === 0) {
      showToast('Nothing to undo', 'info', 1800);
      return;
    }

    const entry = undoStack.pop();
    updateUndoButtonUi();
    const target = entry.target;

    if (!target || !target.isConnected) return;

    try {
      target.focus({ preventScroll: true });
    } catch (e) {
      target.focus();
    }

    if (entry.isInput) {
      const currentVal = target.value || '';
      const expectedAfter = entry.prevValue.slice(0, entry.prevStart) + entry.insertedText + entry.prevValue.slice(entry.prevEnd);
      if (currentVal === expectedAfter) {
        setNativeInputValue(target, entry.prevValue);
        try {
          target.setSelectionRange(entry.prevStart, entry.prevEnd);
        } catch (e) {}
        target.dispatchEvent(new InputEvent('input', {
          bubbles: true,
          cancelable: false,
          inputType: 'historyUndo'
        }));
      } else {
        try {
          document.execCommand('undo');
        } catch (e) {}
      }
      snapshotSelection(target);
    } else {
      let undone = false;
      try {
        undone = document.execCommand('undo');
      } catch (e) {}
      if (!undone) {
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0 && target.contains(sel.anchorNode)) {
          try {
            for (let i = 0; i < entry.insertedText.length; i++) {
              sel.modify('extend', 'backward', 'character');
            }
            document.execCommand('delete');
          } catch (e) {}
        }
      }
      snapshotSelection(target);
    }

    sessionFinalHistory = '';
    updateLiveTranscriptUi('', '');
    showToast('↩ Undid last dictated phrase', 'info', 1800);
  }

  function deleteLastWord() {
    const target = getTargetEditable(false);
    if (!target) return;
    target.focus();

    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
      const val = target.value || '';
      const pos = target.selectionStart ?? val.length;
      if (pos <= 0) return;
      const before = val.slice(0, pos);
      const match = before.match(/(\S+\s*|\s+)$/);
      if (!match) return;
      const newPos = pos - match[0].length;
      const newVal = val.slice(0, newPos) + val.slice(pos);
      setNativeInputValue(target, newVal);
      try {
        target.setSelectionRange(newPos, newPos);
      } catch (e) {}
      target.dispatchEvent(new InputEvent('input', {
        bubbles: true,
        cancelable: false,
        inputType: 'deleteWordBackward'
      }));
      snapshotSelection(target);
    } else if (target.isContentEditable) {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && target.contains(sel.anchorNode)) {
        try {
          sel.modify('extend', 'backward', 'word');
          document.execCommand('delete');
        } catch (e) {}
        snapshotSelection(target);
      }
    }
    showToast('⌫ Deleted last word', 'info', 1600);
  }

  function clearTargetText() {
    const target = getTargetEditable(false);
    if (!target) return;
    target.focus();

    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
      const prevValue = target.value || '';
      setNativeInputValue(target, '');
      try {
        target.setSelectionRange(0, 0);
      } catch (e) {}
      target.dispatchEvent(new InputEvent('input', {
        bubbles: true,
        cancelable: false,
        inputType: 'deleteContent'
      }));
      pushUndoEntry({ target, isInput: true, insertedText: '', prevValue, prevStart: 0, prevEnd: 0 });
      snapshotSelection(target);
    } else if (target.isContentEditable) {
      try {
        document.execCommand('selectAll');
        document.execCommand('delete');
      } catch (e) {}
      snapshotSelection(target);
    }

    sessionFinalHistory = '';
    updateLiveTranscriptUi('', '');
    showToast('🧹 Cleared text field', 'info', 1800);
  }

  // ----------------------------------------------------
  // Mic Permission Helper (Fast-Path via Permissions API)
  // ----------------------------------------------------
  async function ensureMicPermission() {
    // 1. Check Permissions API first to avoid grabbing/releasing audio hardware on every start
    if (navigator.permissions && navigator.permissions.query) {
      try {
        const status = await navigator.permissions.query({ name: 'microphone' });
        if (status.state === 'granted') return true;
        if (status.state === 'denied') return false;
      } catch (e) {
        // Ignore if browser rejects microphone permission query
      }
    }

    // 2. Only trigger getUserMedia when state is 'prompt' or unknown
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
        return true;
      }
    } catch (err) {
      return false;
    }

    return true;
  }

  // ----------------------------------------------------
  // Speech Recognition State Machine
  // ----------------------------------------------------
  function initSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return null;

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      engineRunning = true;
      lastStartTimestamp = Date.now();
      activeLangAtStart = rec.lang;
      setListeningUi(true, false);
    };

    rec.onresult = (event) => {
      let interimRaw = '';
      let finalRaw = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const transcript = res[0]?.transcript || '';
        if (res.isFinal) {
          finalRaw += transcript;
        } else {
          interimRaw += transcript;
        }
      }

      // Live interim preview processing
      let displayInterim = interimRaw;
      if (settings.mode === 'tanglish' && interimRaw) {
        displayInterim = NLP.processTanglish(interimRaw, settings.tanglishFormat, {
          customDict: settings.customDict,
          capitalizeStart: false
        });
      }

      if (!finalRaw.trim()) {
        if (displayInterim) {
          updateLiveTranscriptUi('', displayInterim);
        }
        return;
      }

      // Check voice commands on finalized chunk
      const parsed = NLP.parseVoiceCommand(finalRaw, !!settings.voiceCommands);

      if (parsed.type === 'action') {
        handleVoiceAction(parsed);
        return;
      }

      let processedFinal = parsed.text;

      // Apply Tanglish conversion if in Tanglish mode
      if (settings.mode === 'tanglish' && processedFinal) {
        const target = getTargetEditable(false);
        const capStart = shouldCapitalizeStart(target);
        processedFinal = NLP.processTanglish(processedFinal, settings.tanglishFormat, {
          customDict: settings.customDict,
          capitalizeStart: capStart
        });
      }

      if (processedFinal) {
        updateLiveTranscriptUi(processedFinal, displayInterim);
        insertTextAtCursor(processedFinal);
      }
    };

    rec.onend = () => {
      engineRunning = false;

      if (restartTimer) {
        clearTimeout(restartTimer);
        restartTimer = null;
      }

      if (shouldBeListening) {
        if (pendingRestart) {
          pendingRestart = false;
          rapidRestartCount = 0;
          restartTimer = setTimeout(startRecognitionEngine, 60);
          return;
        }

        // Guard against tight rapid-restart loops (e.g., mic unplugged or blocked mid-session)
        const elapsed = Date.now() - lastStartTimestamp;
        if (elapsed < 1200) {
          rapidRestartCount++;
        } else {
          rapidRestartCount = 0;
        }

        if (rapidRestartCount >= 5) {
          shouldBeListening = false;
          setListeningUi(false);
          showToast('⚠️ Voice recognition stopped unexpectedly. Check your microphone and try again.', 'error', 4500);
          return;
        }

        restartTimer = setTimeout(startRecognitionEngine, 120);
        return;
      }

      setListeningUi(false);
    };

    rec.onerror = (event) => {
      const err = event.error;

      // Benign transient events while continuously listening
      if (err === 'aborted' || (err === 'no-speech' && shouldBeListening)) {
        return;
      }

      shouldBeListening = false;
      pendingRestart = false;
      setListeningUi(false);

      if (err === 'not-allowed' || err === 'service-not-allowed') {
        showToast(
          '🎤 <b>Microphone Access Blocked</b><br>' +
          '1. Click the <b>site settings / lock icon</b> in the address bar.<br>' +
          '2. Set <b>Microphone</b> to <b>Allow</b> and reload this page.',
          'error',
          8000
        );
      } else if (err === 'audio-capture') {
        showToast('🎤 <b>No microphone detected.</b> Please plug in or select an active microphone in system settings.', 'error', 6000);
      } else if (err === 'network') {
        showToast('🌐 <b>Network error:</b> Web Speech recognition needs an active internet connection.', 'error', 5000);
      } else if (err === 'language-not-supported') {
        showToast(`⚠️ Dialect <b>${escapeHtml(rec.lang)}</b> is not supported on this device. Try switching dialect in the extension popup.`, 'error', 5500);
      } else {
        showToast(`⚠️ Voice recognition error: ${escapeHtml(err)}`, 'error', 4500);
      }
    };

    return rec;
  }

  function handleVoiceAction(cmd) {
    switch (cmd.action) {
      case 'undo':
        undoLastInsertion();
        break;
      case 'deleteWord':
        deleteLastWord();
        break;
      case 'clear':
        clearTargetText();
        break;
      case 'stop':
        stopListening();
        showToast('⏹ Voice typing stopped', 'info', 2000);
        break;
      case 'mode':
        if (cmd.mode) {
          selectLanguage(cmd.mode, true);
        }
        break;
      default:
        break;
    }
  }

  function startRecognitionEngine() {
    if (!recognition || !shouldBeListening || engineRunning) return;
    try {
      recognition.lang = getRecognitionLang();
      recognition.start();
    } catch (e) {
      // InvalidStateError can happen if Chrome is still tearing down; retry shortly
      if (e && e.name === 'InvalidStateError' && shouldBeListening) {
        if (restartTimer) clearTimeout(restartTimer);
        restartTimer = setTimeout(startRecognitionEngine, 180);
      } else {
        shouldBeListening = false;
        setListeningUi(false);
      }
    }
  }

  async function startListening(modeOverride) {
    if (!isSiteEnabled()) {
      showToast(`🔇 Voice typing is disabled on <b>${escapeHtml(CURRENT_HOST)}</b>. Enable it from the toolbar icon.`, 'info', 3500);
      return;
    }

    if (!recognition) {
      recognition = initSpeechRecognition();
    }
    if (!recognition) {
      showToast('⚠️ Speech recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge.', 'error', 5500);
      return;
    }

    const target = getTargetEditable(true);
    if (!target) {
      showToast('👆 Click inside any text box or prompt field first.', 'info', 3200);
      return;
    }

    if (modeOverride && ['ta', 'en', 'tanglish'].includes(modeOverride) && modeOverride !== settings.mode) {
      saveSettingsPatch({ mode: modeOverride });
    }

    const desiredLang = getRecognitionLang();

    // If already running, seamlessly switch language if needed
    if (engineRunning) {
      shouldBeListening = true;
      if (activeLangAtStart !== desiredLang) {
        pendingRestart = true;
        try {
          recognition.stop();
        } catch (e) {}
      }
      refreshModeUi();
      return;
    }

    const permitted = await ensureMicPermission();
    if (!permitted) {
      showToast(
        '🎤 <b>Microphone Access Denied</b><br>' +
        'Click the <b>site settings / lock icon</b> left of the URL bar, set <b>Microphone → Allow</b>, then reload.',
        'error',
        7500
      );
      shouldBeListening = false;
      setListeningUi(false);
      return;
    }

    sessionFinalHistory = '';
    rapidRestartCount = 0;
    isDismissedOnPage = false;
    shouldBeListening = true;
    setListeningUi(true, true);
    startRecognitionEngine();
  }

  function stopListening() {
    shouldBeListening = false;
    pendingRestart = false;
    if (restartTimer) {
      clearTimeout(restartTimer);
      restartTimer = null;
    }
    if (recognition && engineRunning) {
      try {
        recognition.stop();
      } catch (e) {}
    }
    setListeningUi(false);
  }

  function toggleListening() {
    if (shouldBeListening || engineRunning) {
      stopListening();
    } else {
      startListening(settings.mode);
    }
  }

  // ----------------------------------------------------
  // Clean Global Event Listeners (Zero Host Page Key Hijacking!)
  // ----------------------------------------------------
  document.addEventListener('focusin', handleEditableActivity, true);
  document.addEventListener('click', handleEditableActivity, true);

  document.addEventListener('focusout', (event) => {
    if (isOwnUiNode(event.target)) return;
    if (focusedEditable) {
      snapshotSelection(focusedEditable);
    }
    scheduleHideCapsule();
  }, true);

  document.addEventListener('selectionchange', () => {
    const active = resolveEditableRoot(getDeepActiveElement());
    if (active) {
      snapshotSelection(active);
    }
  });

  window.addEventListener('resize', schedulePositionUpdate, { passive: true });
  window.addEventListener('scroll', schedulePositionUpdate, { capture: true, passive: true });

  // Close language popover when clicking outside our UI
  document.addEventListener('pointerdown', (e) => {
    if (!isMenuOpen) return;
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [e.target];
    if (!path.includes(langMenuEl) && !path.includes(capsuleEl) && !path.includes(shadowHost)) {
      hideLanguageMenu();
    }
  }, true);

  // Non-interfering keyboard shortcuts ONLY for our menu & toggle commands
  window.addEventListener('keydown', (event) => {
    if (!isSiteEnabled()) return;

    // Menu quick keys ONLY while our popover menu is open
    if (isMenuOpen) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        hideLanguageMenu();
        return;
      }
      if (!event.ctrlKey && !event.altKey && !event.metaKey) {
        if (event.key === '1') {
          event.preventDefault();
          event.stopPropagation();
          selectLanguage('ta', true);
          return;
        }
        if (event.key === '2') {
          event.preventDefault();
          event.stopPropagation();
          selectLanguage('en', true);
          return;
        }
        if (event.key === '3') {
          event.preventDefault();
          event.stopPropagation();
          selectLanguage('tanglish', true);
          return;
        }
      }
    }

    // Fallback in-page toggle shortcut: Ctrl+Shift+Y (or Cmd+Shift+Y on macOS)
    if ((event.ctrlKey || event.metaKey) && event.shiftKey && !event.altKey && event.key.toLowerCase() === 'y') {
      event.preventDefault();
      toggleListening();
      return;
    }

    // Quick language cycle / menu shortcut: Alt+Shift+L
    if (event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey && event.key.toLowerCase() === 'l') {
      event.preventDefault();
      if (shouldBeListening) {
        cycleLanguageMode();
      } else {
        const target = getTargetEditable(true);
        if (target) {
          showCapsule();
          toggleLanguageMenu();
        } else {
          cycleLanguageMode();
        }
      }
    }
  }, true);

  // Release microphone cleanly when navigating away
  window.addEventListener('pagehide', () => {
    if (shouldBeListening || engineRunning) {
      stopListening();
    }
  });

  // ----------------------------------------------------
  // Extension Messaging & Storage Sync
  // ----------------------------------------------------
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'sync') return;
      const prevLang = getRecognitionLang();
      let siteDisabledChanged = false;

      for (const [key, change] of Object.entries(changes)) {
        settings[key] = change.newValue;
        if (key === 'enabled' || key === 'disabledSites' || key === 'showFloatingButton') {
          siteDisabledChanged = true;
        }
      }

      if (!isSiteEnabled()) {
        stopListening();
        hideCapsule();
        return;
      }

      if (siteDisabledChanged && !settings.showFloatingButton && !shouldBeListening) {
        hideCapsule();
      }

      refreshModeUi();
      updateQuickToggleUi();

      if (liveBarEl && shouldBeListening) {
        liveBarEl.classList.toggle('is-visible', !!settings.showLiveTranscript);
      }

      // If language/dialect changed from popup while actively listening, seamlessly restart
      const nextLang = getRecognitionLang();
      if ((shouldBeListening || engineRunning) && prevLang !== nextLang) {
        pendingRestart = true;
        try {
          recognition.stop();
        } catch (e) {}
      }
    });
  }

  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (!msg || typeof msg.action !== 'string') return;

      switch (msg.action) {
        case 'toggle-voice':
          toggleListening();
          sendResponse({ ok: true, listening: shouldBeListening });
          break;
        case 'cycle-language':
          cycleLanguageMode();
          sendResponse({ ok: true, mode: settings.mode });
          break;
        case 'start-voice':
          isDismissedOnPage = false;
          startListening(msg.mode || settings.mode);
          sendResponse({ ok: true });
          break;
        case 'stop-voice':
          stopListening();
          sendResponse({ ok: true });
          break;
        case 'show-capsule':
          sendResponse({ ok: reopenCapsuleOnPage(), capsuleVisible: isCapsuleVisible, dismissed: isDismissedOnPage });
          break;
        case 'hide-capsule':
          closeCapsuleOnPage(false);
          sendResponse({ ok: true, capsuleVisible: isCapsuleVisible, dismissed: isDismissedOnPage });
          break;
        case 'get-status':
          sendResponse({
            ok: true,
            listening: shouldBeListening,
            capsuleVisible: isCapsuleVisible,
            dismissed: isDismissedOnPage,
            mode: settings.mode,
            hostname: CURRENT_HOST,
            siteEnabled: isSiteEnabled(),
            speechSupported: 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window
          });
          break;
        default:
          break;
      }
      return true;
    });
  }

  // ----------------------------------------------------
  // Bootstrap
  // ----------------------------------------------------
  safeStorageGet((loaded) => {
    settings = loaded;
    migrateLegacyLocalStorage(loaded);
    // Check if an editable element is ALREADY focused at load time (e.g., Google Search auto-focus)
    const active = resolveEditableRoot(getDeepActiveElement());
    if (active && isSiteEnabled() && settings.showFloatingButton) {
      focusedEditable = active;
      observeTargetResize(active);
      snapshotSelection(active);
      showCapsule();
    }
  });
})();
