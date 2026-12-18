// Tamil Voice Prompt Typer - Popup Controller

'use strict';

const DEFAULT_SETTINGS = {
  enabled: true,
  mode: 'ta',
  tanglishFormat: 'mixed',
  tamilDialect: 'ta-IN',
  englishDialect: 'en-IN',
  voiceCommands: true,
  autoSpace: true,
  showFloatingButton: true,
  showLiveTranscript: true,
  disabledSites: [],
  customDict: {}
};

let settings = { ...DEFAULT_SETTINGS };
let activeTabId = null;
let activeHostname = null;
let activeListening = false;
let activeCapsuleVisible = false;
let activeDismissed = false;
let tabReachable = false;

// DOM Refs
const globalEnabledEl = document.getElementById('global-enabled');
const siteStatusDot = document.getElementById('site-status-dot');
const siteHostEl = document.getElementById('site-host');
const btnToggleMic = document.getElementById('btn-toggle-mic');
const btnToggleCapsule = document.getElementById('btn-toggle-capsule');
const btnToggleSite = document.getElementById('btn-toggle-site');
const tamilDialectEl = document.getElementById('tamil-dialect');
const englishDialectEl = document.getElementById('english-dialect');
const optVoiceCmds = document.getElementById('opt-voice-cmds');
const optAutoSpace = document.getElementById('opt-auto-space');
const optShowFab = document.getElementById('opt-show-fab');
const optShowLive = document.getElementById('opt-show-live');
const disabledSitesList = document.getElementById('disabled-sites-list');
const dictForm = document.getElementById('dict-form');
const dictTamilInput = document.getElementById('dict-tamil');
const dictEnglishInput = document.getElementById('dict-english');
const dictListEl = document.getElementById('dict-list');
const btnShortcuts = document.getElementById('btn-shortcuts');

function savePatch(patch) {
  settings = { ...settings, ...patch };
  chrome.storage.sync.set(patch);
  renderAll();
}

// ----------------------------------------------------
// Rendering
// ----------------------------------------------------
function renderAll() {
  globalEnabledEl.checked = !!settings.enabled;

  // Mode cards & Tanglish subformat pills
  document.querySelectorAll('.mode-card').forEach((card) => {
    card.classList.toggle('is-active', card.dataset.mode === settings.mode);
  });
  document.querySelectorAll('.sub-pill').forEach((pill) => {
    pill.classList.toggle('is-active', pill.dataset.format === settings.tanglishFormat);
  });

  // Dialects & Toggles
  tamilDialectEl.value = settings.tamilDialect || 'ta-IN';
  englishDialectEl.value = settings.englishDialect || 'en-IN';
  optVoiceCmds.checked = !!settings.voiceCommands;
  optAutoSpace.checked = !!settings.autoSpace;
  optShowFab.checked = !!settings.showFloatingButton;
  optShowLive.checked = !!settings.showLiveTranscript;

  renderSiteBar();
  renderDisabledSites();
  renderCustomDict();
}

function renderSiteBar() {
  siteStatusDot.className = 'status-dot';

  if (!activeHostname) {
    siteHostEl.textContent = 'Restricted browser page';
    btnToggleMic.disabled = true;
    btnToggleMic.textContent = 'Start Mic';
    btnToggleMic.classList.remove('is-stop');
    btnToggleCapsule.disabled = true;
    btnToggleCapsule.textContent = 'Show on Page';
    btnToggleCapsule.classList.remove('is-close');
    btnToggleSite.disabled = true;
    btnToggleSite.textContent = 'Disable';
    return;
  }

  const isDisabledSite = (settings.disabledSites || []).includes(activeHostname);
  const effectiveEnabled = settings.enabled && !isDisabledSite;

  siteHostEl.textContent = activeHostname;
  btnToggleSite.disabled = false;
  btnToggleSite.textContent = isDisabledSite ? 'Enable' : 'Disable';

  if (!effectiveEnabled) {
    siteStatusDot.classList.add('is-disabled');
    btnToggleMic.disabled = true;
    btnToggleMic.textContent = 'Paused';
    btnToggleMic.classList.remove('is-stop');
    btnToggleCapsule.disabled = true;
    btnToggleCapsule.textContent = 'Show on Page';
    btnToggleCapsule.classList.remove('is-close');
  } else if (!tabReachable) {
    siteHostEl.textContent = `${activeHostname} (reload tab)`;
    btnToggleMic.disabled = true;
    btnToggleMic.textContent = 'Start Mic';
    btnToggleMic.classList.remove('is-stop');
    btnToggleCapsule.disabled = true;
    btnToggleCapsule.textContent = 'Show on Page';
    btnToggleCapsule.classList.remove('is-close');
  } else {
    if (activeListening) {
      siteStatusDot.classList.add('is-listening');
      btnToggleMic.disabled = false;
      btnToggleMic.textContent = 'Stop Mic';
      btnToggleMic.classList.add('is-stop');
    } else {
      siteStatusDot.classList.add('is-ready');
      btnToggleMic.disabled = false;
      btnToggleMic.textContent = 'Start Mic';
      btnToggleMic.classList.remove('is-stop');
    }

    btnToggleCapsule.disabled = false;
    if (activeCapsuleVisible) {
      btnToggleCapsule.textContent = 'Close on Page';
      btnToggleCapsule.classList.add('is-close');
    } else {
      btnToggleCapsule.textContent = 'Show on Page';
      btnToggleCapsule.classList.remove('is-close');
    }
  }
}

function renderDisabledSites() {
  const list = settings.disabledSites || [];
  disabledSitesList.innerHTML = '';

  if (list.length === 0) {
    const empty = document.createElement('span');
    empty.className = 'empty-note';
    empty.textContent = 'Enabled on all websites.';
    disabledSitesList.appendChild(empty);
    return;
  }

  for (const host of list) {
    const chip = document.createElement('span');
    chip.className = 'site-chip';
    const label = document.createElement('span');
    label.textContent = host;
    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.textContent = '×';
    removeBtn.title = `Re-enable on ${host}`;
    removeBtn.addEventListener('click', () => {
      const next = (settings.disabledSites || []).filter((h) => h !== host);
      savePatch({ disabledSites: next });
    });
    chip.append(label, removeBtn);
    disabledSitesList.appendChild(chip);
  }
}

function renderCustomDict() {
  const dict = settings.customDict || {};
  const entries = Object.entries(dict);
  dictListEl.innerHTML = '';

  if (entries.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-note';
    empty.textContent = 'No custom words yet. Added words override the built-in Tanglish dictionary.';
    dictListEl.appendChild(empty);
    return;
  }

  for (const [taWord, enWord] of entries) {
    const row = document.createElement('div');
    row.className = 'dict-row';

    const pair = document.createElement('div');
    pair.className = 'dict-pair';

    const taSpan = document.createElement('span');
    taSpan.className = 'dict-ta';
    taSpan.textContent = taWord;

    const arrow = document.createElement('span');
    arrow.className = 'dict-arrow';
    arrow.textContent = '→';

    const enSpan = document.createElement('span');
    enSpan.className = 'dict-en';
    enSpan.textContent = enWord;

    pair.append(taSpan, arrow, enSpan);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'dict-del';
    delBtn.textContent = '×';
    delBtn.title = 'Remove custom entry';
    delBtn.addEventListener('click', () => {
      const nextDict = { ...(settings.customDict || {}) };
      delete nextDict[taWord];
      savePatch({ customDict: nextDict });
    });

    row.append(pair, delBtn);
    dictListEl.appendChild(row);
  }
}

// ----------------------------------------------------
// Active Tab Query
// ----------------------------------------------------
function queryTabStatus(autoReopen = false, allowInjectRetry = true) {
  if (activeTabId === null) {
    renderSiteBar();
    return;
  }

  chrome.tabs.sendMessage(activeTabId, { action: 'get-status' }, (res) => {
    if (chrome.runtime.lastError || !res) {
      // Tab may have been open before extension reload: auto-inject content scripts once
      if (allowInjectRetry && chrome.scripting && chrome.scripting.executeScript) {
        chrome.scripting.executeScript(
          { target: { tabId: activeTabId }, files: ['tanglish.js', 'content.js'] },
          () => {
            if (chrome.runtime.lastError) {
              tabReachable = false;
              activeListening = false;
              activeCapsuleVisible = false;
              renderSiteBar();
              return;
            }
            setTimeout(() => queryTabStatus(autoReopen, false), 80);
          }
        );
        return;
      }
      tabReachable = false;
      activeListening = false;
      activeCapsuleVisible = false;
      renderSiteBar();
      return;
    }

    tabReachable = true;
    activeListening = !!res.listening;
    activeCapsuleVisible = !!res.capsuleVisible;
    activeDismissed = !!res.dismissed;

    // Clicking the extension toolbar icon automatically reopens the floating widget on the page
    const isDisabledSite = (settings.disabledSites || []).includes(activeHostname);
    const shouldAutoShow = autoReopen && settings.enabled && !isDisabledSite && (activeDismissed || (settings.showFloatingButton && !activeCapsuleVisible));

    if (shouldAutoShow) {
      chrome.tabs.sendMessage(activeTabId, { action: 'show-capsule' }, (showRes) => {
        if (!chrome.runtime.lastError && showRes && showRes.ok) {
          activeCapsuleVisible = !!showRes.capsuleVisible;
          activeDismissed = !!showRes.dismissed;
        }
        renderSiteBar();
      });
    } else {
      renderSiteBar();
    }
  });
}

function inspectActiveTab() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs && tabs[0];
    if (!tab || !tab.url) {
      renderSiteBar();
      return;
    }

    try {
      const parsed = new URL(tab.url);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'file:') {
        activeTabId = tab.id;
        activeHostname = parsed.hostname || 'local';
      } else {
        activeTabId = null;
        activeHostname = null;
      }
    } catch (e) {
      activeTabId = null;
      activeHostname = null;
    }

    queryTabStatus(true, true);
  });
}

// ----------------------------------------------------
// Event Wiring
// ----------------------------------------------------
document.querySelectorAll('.tab').forEach((tabBtn) => {
  tabBtn.addEventListener('click', () => {
    const target = tabBtn.dataset.tab;
    document.querySelectorAll('.tab').forEach((b) => {
      const isAct = b === tabBtn;
      b.classList.toggle('is-active', isAct);
      b.setAttribute('aria-selected', String(isAct));
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('is-active', panel.id === `panel-${target}`);
    });
  });
});

globalEnabledEl.addEventListener('change', () => {
  savePatch({ enabled: globalEnabledEl.checked });
});

document.querySelectorAll('.mode-card').forEach((card) => {
  card.addEventListener('click', (e) => {
    if (e.target.closest('.sub-pill')) return;
    savePatch({ mode: card.dataset.mode });
  });
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      savePatch({ mode: card.dataset.mode });
    }
  });
});

document.querySelectorAll('.sub-pill').forEach((pill) => {
  pill.addEventListener('click', (e) => {
    e.stopPropagation();
    savePatch({ mode: 'tanglish', tanglishFormat: pill.dataset.format });
  });
});

tamilDialectEl.addEventListener('change', () => savePatch({ tamilDialect: tamilDialectEl.value }));
englishDialectEl.addEventListener('change', () => savePatch({ englishDialect: englishDialectEl.value }));
optVoiceCmds.addEventListener('change', () => savePatch({ voiceCommands: optVoiceCmds.checked }));
optAutoSpace.addEventListener('change', () => savePatch({ autoSpace: optAutoSpace.checked }));
optShowFab.addEventListener('change', () => savePatch({ showFloatingButton: optShowFab.checked }));
optShowLive.addEventListener('change', () => savePatch({ showLiveTranscript: optShowLive.checked }));

btnToggleMic.addEventListener('click', () => {
  if (activeTabId === null || !tabReachable) return;
  const action = activeListening ? 'stop-voice' : 'start-voice';
  chrome.tabs.sendMessage(activeTabId, { action, mode: settings.mode }, () => {
    void chrome.runtime.lastError;
    activeListening = !activeListening;
    if (action === 'start-voice') {
      activeCapsuleVisible = true;
      activeDismissed = false;
    }
    renderSiteBar();
    if (action === 'start-voice') {
      window.close();
    }
  });
});

btnToggleCapsule.addEventListener('click', () => {
  if (activeTabId === null || !tabReachable) return;
  const action = activeCapsuleVisible ? 'hide-capsule' : 'show-capsule';
  if (action === 'show-capsule' && !settings.showFloatingButton) {
    savePatch({ showFloatingButton: true });
  }
  chrome.tabs.sendMessage(activeTabId, { action }, (res) => {
    void chrome.runtime.lastError;
    if (res && typeof res.capsuleVisible === 'boolean') {
      activeCapsuleVisible = res.capsuleVisible;
      activeDismissed = !!res.dismissed;
    } else {
      activeCapsuleVisible = action === 'show-capsule';
    }
    renderSiteBar();
    if (action === 'show-capsule') {
      window.close();
    }
  });
});

btnToggleSite.addEventListener('click', () => {
  if (!activeHostname) return;
  const list = settings.disabledSites || [];
  const wasDisabled = list.includes(activeHostname);
  const next = wasDisabled
    ? list.filter((h) => h !== activeHostname)
    : [...list, activeHostname];
  savePatch({ disabledSites: next });
  if (wasDisabled && activeTabId !== null && tabReachable) {
    setTimeout(() => {
      chrome.tabs.sendMessage(activeTabId, { action: 'show-capsule' }, (res) => {
        if (!chrome.runtime.lastError && res && res.ok) {
          activeCapsuleVisible = !!res.capsuleVisible;
          activeDismissed = !!res.dismissed;
          renderSiteBar();
        }
      });
    }, 80);
  }
});

dictForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const ta = dictTamilInput.value.trim();
  const en = dictEnglishInput.value.trim();
  if (!ta || !en) return;
  const nextDict = { ...(settings.customDict || {}), [ta]: en };
  savePatch({ customDict: nextDict });
  dictTamilInput.value = '';
  dictEnglishInput.value = '';
  dictTamilInput.focus();
});

btnShortcuts.addEventListener('click', () => {
  chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
});

// Initialize
chrome.storage.sync.get(DEFAULT_SETTINGS, (loaded) => {
  settings = { ...DEFAULT_SETTINGS, ...loaded };
  renderAll();
  inspectActiveTab();
});
