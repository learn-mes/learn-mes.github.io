// ══════════════════════════════════════════
// ANDROID-APP.JS — "Download the Android app" links ([data-android-download])
// on the home page and buy.html. They point at the APK on the latest GitHub
// release, the same file installed apps update from (version.json apkUrl).
// Inside the Android app they would only download the app again, so they're
// removed there. window.androidBridge is how Capacitor talks to Android and
// exists on every page the app shows, including buy.html, which doesn't load
// the Capacitor runtime.
// ══════════════════════════════════════════
(function () {
  const nativeApp = !!(window.androidBridge ||
    (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()));
  if (!nativeApp) return;
  document.querySelectorAll('[data-android-download]').forEach((el) => el.remove());
})();
