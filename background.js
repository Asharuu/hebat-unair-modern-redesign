// HEBAT UNAIR Modern Redesign - Background Service Worker
chrome.runtime.onInstalled.addListener(() => {
  console.log('[HEBAT Modern Redesign] Extension installed successfully.');
  
  // Set default settings if not exists
  chrome.storage.sync.get(['modernMode', 'theme', 'accentColor', 'compactMode', 'showQuickLinks'], (res) => {
    const defaults = {
      modernMode: res.modernMode !== undefined ? res.modernMode : true,
      theme: res.theme || 'light', // 'light' | 'dark' | 'oled'
      accentColor: res.accentColor || '#0b57d0', // UNAIR Royal Blue default
      compactMode: res.compactMode !== undefined ? res.compactMode : false,
      showQuickLinks: res.showQuickLinks !== undefined ? res.showQuickLinks : true
    };
    chrome.storage.sync.set(defaults);
  });
});

// Listen for messages from content script to update badge
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'UPDATE_PENDING_TASKS_COUNT') {
    const count = message.count || 0;
    if (count > 0) {
      chrome.action.setBadgeText({ text: count.toString(), tabId: sender.tab?.id });
      chrome.action.setBadgeBackgroundColor({ color: '#dc2626' }); // Red alert badge
    } else {
      chrome.action.setBadgeText({ text: '', tabId: sender.tab?.id });
    }
    sendResponse({ status: 'ok' });
  }
});
