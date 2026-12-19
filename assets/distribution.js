// Which edition of the app this is. CI sets window.APP_DISTRIBUTION in
// build-version.js (loaded just before this file):
//   "direct"  the website and the GitHub APK: sells with Razorpay, and the
//             APK shows its own update banner (update-check.js)
//   "store"   PhonePe (Indus) Appstore: sells with Razorpay; the store
//             delivers updates
//   "play"    Google Play: sells NOTHING inside the app. Play's payments
//             policy allows only Google Play Billing for digital content, so
//             this edition hides every price, Buy button and link to the
//             pricing page, and only unlocks what the signed-in account
//             already owns. Play delivers updates.
// Loaded in <head>, so the no-purchase class is on <html> before anything
// paints (enhance.css hides the purchase UI with it).
(function () {
  var name = window.APP_DISTRIBUTION || 'direct';
  var sellsInApp = name !== 'play';
  window.MES_DISTRIBUTION = { name: name, sellsInApp: sellsInApp, storeUpdates: name === 'store' || name === 'play' };
  if (sellsInApp) return;
  document.documentElement.classList.add('no-purchase');
  // The sales page ships inside the app too; never show it in this edition.
  if (/(^|\/)buy\.html$/.test(location.pathname)) location.replace('index.html');
})();
