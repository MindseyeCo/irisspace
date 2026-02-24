const webview = document.getElementById('iris-webview');
const navForm = document.getElementById('nav-form');
const urlInput = document.getElementById('url-input');
const privacyBtn = document.getElementById('privacy-btn');
const privacyPanel = document.getElementById('privacy-panel');
const fpsMode = document.getElementById('fps-mode');
const ghostBoot = document.getElementById('ghost-boot');
const strictMode = document.getElementById('strict-mode');
const clearData = document.getElementById('clear-data');
const backBtn = document.getElementById('back-btn');
const forwardBtn = document.getElementById('forward-btn');
const reloadBtn = document.getElementById('reload-btn');
const homeBtn = document.getElementById('home-btn');
const loadStatus = document.getElementById('load-status');
const themeSelect = document.getElementById('theme-select');
const quickLinks = document.querySelectorAll('.quick-link');

function normalizeTarget(value) {
  if (!value) return 'https://duckduckgo.com';
  const trimmed = value.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) return `https://${trimmed}`;
  return `https://duckduckgo.com/?q=${encodeURIComponent(trimmed)}`;
}

function applyTheme(theme) {
  document.body.dataset.theme = theme;
}

async function loadSettings() {
  const settings = await window.irisApi.getSettings();
  fpsMode.checked = settings.fpsStabilityMode;
  ghostBoot.checked = settings.ghostBootMode;
  strictMode.checked = settings.strictMode;
  themeSelect.value = settings.theme;
  applyTheme(settings.theme);
}

function navigateTo(target) {
  const normalized = normalizeTarget(target);
  webview.src = normalized;
  urlInput.value = normalized;
}

navForm.addEventListener('submit', (event) => {
  event.preventDefault();
  navigateTo(urlInput.value);
});

webview.addEventListener('did-start-loading', () => {
  loadStatus.textContent = 'Loading';
});

webview.addEventListener('did-stop-loading', () => {
  loadStatus.textContent = 'Ready';
  urlInput.value = webview.getURL();
});

webview.addEventListener('did-fail-load', () => {
  loadStatus.textContent = 'Load failed';
});

privacyBtn.addEventListener('click', () => {
  privacyPanel.classList.toggle('hidden');
});

backBtn.addEventListener('click', () => {
  if (webview.canGoBack()) webview.goBack();
});

forwardBtn.addEventListener('click', () => {
  if (webview.canGoForward()) webview.goForward();
});

reloadBtn.addEventListener('click', () => {
  webview.reload();
});

homeBtn.addEventListener('click', () => {
  navigateTo('https://duckduckgo.com');
});

fpsMode.addEventListener('change', async () => {
  await window.irisApi.updateSettings({ fpsStabilityMode: fpsMode.checked });
});

ghostBoot.addEventListener('change', async () => {
  await window.irisApi.updateSettings({ ghostBootMode: ghostBoot.checked });
});

strictMode.addEventListener('change', async () => {
  await window.irisApi.updateSettings({ strictMode: strictMode.checked });
  if (strictMode.checked) {
    webview.executeJavaScript(`
      const style = document.createElement('style');
      style.textContent = '* { animation-duration: 0s !important; }';
      document.documentElement.appendChild(style);
    `).catch(() => undefined);
  }
});

themeSelect.addEventListener('change', async () => {
  applyTheme(themeSelect.value);
  await window.irisApi.updateSettings({ theme: themeSelect.value });
});

clearData.addEventListener('click', async () => {
  await window.irisApi.clearSessionData();
  loadStatus.textContent = 'Session cleared';
  setTimeout(() => {
    loadStatus.textContent = 'Ready';
  }, 1200);
});

quickLinks.forEach((button) => {
  button.addEventListener('click', () => {
    navigateTo(button.dataset.url);
  });
});

loadSettings();
