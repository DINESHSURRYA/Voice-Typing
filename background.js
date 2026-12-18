// Tamil Voice Prompt Typer - MV3 Background Service Worker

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

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(DEFAULT_SETTINGS, (current) => {
    if (chrome.runtime.lastError) return;
    chrome.storage.sync.set({ ...DEFAULT_SETTINGS, ...current });
  });
});

// Forward browser-level keyboard commands to the active tab's content script
chrome.commands.onCommand.addListener((command) => {
  if (command !== 'toggle-voice' && command !== 'cycle-language') return;

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const activeTab = tabs && tabs[0];
    if (!activeTab || typeof activeTab.id !== 'number') return;

    chrome.tabs.sendMessage(activeTab.id, { action: command }, () => {
      // Suppress expected error on restricted pages (chrome://, edge://, Chrome Web Store)
      void chrome.runtime.lastError;
    });
  });
});
