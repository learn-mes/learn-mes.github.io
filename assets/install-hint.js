// ══════════════════════════════════════════
// INSTALL-HINT.JS — iPhone/iPad only. iOS never offers to install a web app
// on its own, so this explains the two taps (Share → Add to Home Screen).
// In-app browsers (LinkedIn, Facebook, Instagram…) can't add to the home
// screen at all; those visitors are told to open the page in Safari first.
//
// Never shown: off iOS, inside the native app, when already installed, or
// for 30 days after "Not now".
// ══════════════════════════════════════════
(function () {
  const DISMISS_KEY = 'mes_ios_install_dismissed_v1';
  const SNOOZE_MS = 30 * 24 * 60 * 60 * 1000;
  const SHOW_AFTER_MS = 2500;

  const ua = navigator.userAgent || '';
  // iPadOS 13+ reports itself as a Mac; a touch screen gives it away.
  const isIPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const isIOS = isIPad || /iPhone|iPod/.test(ua);
  const device = isIPad ? 'iPad' : 'iPhone';
  const installed = navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  const nativeApp = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  if (!isIOS || installed || nativeApp) return;

  let dismissedAt = 0;
  try { dismissedAt = parseInt(localStorage.getItem(DISMISS_KEY) || '0', 10); } catch (e) {}
  if (Date.now() - dismissedAt < SNOOZE_MS) return;

  const inAppBrowser = /LinkedInApp|FBAN|FBAV|Instagram|Line\/|Twitter|MicroMessenger|GSA\//.test(ua);

  const SHARE_ICON =
    '<svg class="install-hint-share" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M8 10H6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
    '</svg>';

  function build() {
    if (document.getElementById('installHint')) return;
    const box = document.createElement('aside');
    box.id = 'installHint';
    box.setAttribute('aria-label', 'Install MES Architect on this device');
    const steps = inAppBrowser
      ? '<p class="install-hint-text"><strong>Install MES Architect on your ' + device + '</strong>' +
        'This in-app browser can’t install apps. Tap <b>•••</b> and choose <b>Open in Safari</b> (or <b>Open in browser</b>) — you can install it from there.</p>'
      : '<p class="install-hint-text"><strong>Install MES Architect on your ' + device + '</strong>' +
        'Tap ' + SHARE_ICON + '<b>Share</b>, then <b>Add to Home Screen</b>. It opens full-screen, like an app — and works offline.</p>';
    box.innerHTML = steps +
      '<button type="button" class="install-hint-close" id="installHintClose">Not now</button>';
    document.body.appendChild(box);
    document.getElementById('installHintClose').addEventListener('click', () => {
      try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) {}
      box.remove();
    });
  }

  window.addEventListener('load', () => setTimeout(build, SHOW_AFTER_MS));
})();
