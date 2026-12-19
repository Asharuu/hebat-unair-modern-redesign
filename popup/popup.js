// Popup Script for HEBAT UNAIR Modern Redesign
document.addEventListener('DOMContentLoaded', () => {
  const toggleModern = document.getElementById('toggle-modern');
  const themeBtns = document.querySelectorAll('.theme-btn');

  // Load saved preferences
  chrome.storage.sync.get(['modernMode', 'theme'], (res) => {
    if (res.modernMode !== undefined) {
      toggleModern.checked = res.modernMode;
    }
    
    const activeTheme = res.theme || 'light';
    themeBtns.forEach(btn => {
      if (btn.dataset.theme === activeTheme) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  });

  // Toggle Modern UI Mode
  toggleModern.addEventListener('change', () => {
    const isEnabled = toggleModern.checked;
    chrome.storage.sync.set({ modernMode: isEnabled }, () => {
      notifyContentScript();
    });
  });

  // Change Theme
  themeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const selectedTheme = btn.dataset.theme;
      
      themeBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      chrome.storage.sync.set({ theme: selectedTheme }, () => {
        notifyContentScript();
      });
    });
  });

  // Notify Active Tab to update UI immediately
  function notifyContentScript() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.reload(tabs[0].id);
      }
    });
  }
});
