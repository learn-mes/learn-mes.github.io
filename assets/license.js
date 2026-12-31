// ══════════════════════════════════════════
// LICENSE.JS — lock screens, reveal/re-lock, and the offline copy of paid
// modules. The content itself never ships in this bundle: the backend
// serves it only to signed-in accounts that own the module (account.js),
// and this file shows it, caches it on the device for offline use, and
// takes it away again when the server does.
// ══════════════════════════════════════════

const UNLOCKED_CACHE_KEY = 'mes_unlocked_content_v1'; // { [moduleIndex]: html served by the API }
// Left behind by the retired licence-key unlock; removed on load.
const LEGACY_KEY_STORAGE = ['mes_bundle_key_v1', 'mes_individual_keys_v1'];

// ── Purchase links now live in assets/purchase-links.js (window.PURCHASE_LINKS),
// shared with the standalone sales page at buy.html so both "Buy" surfaces
// read the same config and can't drift. ──

// Checkout for exactly this one module (section index → product code).
// Deliberately never falls back to the bundle link: "Purchase Access to
// This Module" must not quietly sell the ₹2,499 bundle. null → the caller
// shows its "contact the seller" fallback instead.
function purchaseLinkFor(moduleIndex) {
  return PURCHASE_LINKS.hrefFor(moduleIndex + 1);
}
window.purchaseLinkFor = purchaseLinkFor;

function loadUnlockedCache() {
  try { return JSON.parse(localStorage.getItem(UNLOCKED_CACHE_KEY)) || {}; }
  catch (e) { return {}; }
}
function saveUnlockedCache(map) {
  localStorage.setItem(UNLOCKED_CACHE_KEY, JSON.stringify(map));
}

// Module content written with code-comment style labels ("// THE CORE
// IDEA") shows the label without the slashes. The "// " is wrapped in a
// hidden span rather than deleted: translations match blocks by their
// text (translate.js hashBlockElement), and this keeps that text the same.
function hideLabelSlashes(root) {
  if (!root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!/^\s*\/\/\s/.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
      const parent = node.parentElement;
      if (!parent || parent.closest('pre, code, textarea, script, style, .diagram, .label-slash')) return NodeFilter.FILTER_REJECT;
      // Only a label's opening text, never "//" in the middle of a sentence.
      return parent.textContent.trimStart().startsWith('//') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    }
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach((node) => {
    const m = /^(\s*)(\/\/\s*)/.exec(node.nodeValue);
    const slash = document.createElement('span');
    slash.className = 'label-slash';
    slash.setAttribute('aria-hidden', 'true');
    slash.textContent = m[2];
    const rest = node.splitText(m[1].length);
    rest.nodeValue = rest.nodeValue.slice(m[2].length);
    rest.parentNode.insertBefore(slash, rest);
  });
}
window.hideLabelSlashes = hideLabelSlashes;

function revealModule(gate, plaintext) {
  const unlockedDiv = gate.nextElementSibling;
  unlockedDiv.innerHTML = window.neutralizeInlineHandlers(plaintext);
  unlockedDiv.style.display = '';
  gate.style.display = 'none';
  gate.classList.add('unlocked');
  // Newly-revealed content needs the same DOM-scanning enhancements every
  // other module already got on page load.
  if (window.injectStars) window.injectStars();
  if (window.wrapTables) window.wrapTables();
  const grid = document.getElementById('homeGrid');
  if (grid) grid.dataset.built = '0'; // force the lock badge to refresh next Home render
  // Quiz Mode memoizes its deck the first time anything asks for it (see
  // enhance.js buildQuizDeck) — that can happen before this module's
  // content exists yet (enhance.js's own DOMContentLoaded handler runs
  // before this file's restore-from-cache loop finishes), silently
  // freezing its questions out of the deck for the rest of the session.
  // `quizDeck` is enhance.js's shared top-level `let` — reachable here
  // since both files execute in the same global scope.
  if (typeof quizDeck !== 'undefined') quizDeck = null;
  // Mock Interview & Quiz Mode's #quiz-root mount point doesn't exist
  // until this exact reveal — showSection(16) already calls renderQuiz()
  // on navigation, but a user can also unlock while already sitting on
  // this now-locked module without navigating away and back.
  if (gate.dataset.module === '16' && window.renderQuiz) window.renderQuiz();
  if (window.tidyChatBubbles) window.tidyChatBubbles(unlockedDiv);
  hideLabelSlashes(unlockedDiv);
  // The translate controls were built once on page load and dimmed/disabled
  // for whichever modules were still locked at that point — re-check now
  // that this one just unlocked.
  if (window.refreshTranslateLockUI) window.refreshTranslateLockUI(gate.dataset.module);
  if (window.renderModuleStatus) window.renderModuleStatus(parseInt(gate.dataset.module, 10));
  updateGlobalBuyRow();
}

// The reverse of revealModule: access was taken away (refund or revoke by
// the admin, sign-out, account deleted, device removed). The text is
// removed from the page, not just hidden, and the lock screen comes back
// with its Buy button.
function relockModule(gate) {
  if (!gate.classList.contains('unlocked')) return;
  const unlockedDiv = gate.nextElementSibling;
  if (unlockedDiv) { unlockedDiv.replaceChildren(); unlockedDiv.style.display = 'none'; }
  gate.classList.remove('unlocked');
  gate.style.display = '';
  addPreviewHookToGate(gate);
  addBuyLinkToGate(gate);
  addPreviewTopicsToGate(gate);
  const grid = document.getElementById('homeGrid');
  if (grid) grid.dataset.built = '0';
  if (typeof quizDeck !== 'undefined') quizDeck = null;
  if (window.refreshTranslateLockUI) window.refreshTranslateLockUI(gate.dataset.module);
  if (window.renderModuleStatus) window.renderModuleStatus(parseInt(gate.dataset.module, 10));
  updateGlobalBuyRow();
}

// "Get full access" in Settings is pointless once nothing is locked.
function updateGlobalBuyRow() {
  const row = document.getElementById('globalLicenseRow');
  if (row) row.style.display = document.querySelector('.locked-gate:not(.unlocked)') ? '' : 'none';
}

// Account-based unlock (assets/account.js): content comes from the API
// and goes through the same reveal + offline cache.
//
// Each saved module keeps the version the server gave it, so a module that
// has since been extended is fetched again (account.js sync).
const CONTENT_VERSIONS_KEY = 'mes_content_versions_v1';
function loadContentVersions() {
  try { return JSON.parse(localStorage.getItem(CONTENT_VERSIONS_KEY)) || {}; }
  catch (e) { return {}; }
}
window.savedContentVersion = (section) => loadContentVersions()[section];

// The story chapter goes around the module's own blocks, which stay exactly
// as they are (translations match them by position). The licensee line stays
// last.
function withStory(html, story) {
  if (!story) return html;
  const part = (inner) => '<div class="story-part">' + inner + '</div>';
  const at = html.lastIndexOf('<div class="licensee-mark">');
  const end = at < 0 ? html.length : at;
  return part(story.start) + html.slice(0, end) + part(story.end) + html.slice(end);
}
window.withStory = withStory;

function revealModuleFromServer(section, html, version) {
  const gate = document.querySelector('.locked-gate[data-module="' + section + '"]');
  if (!gate) return;
  const cache = loadUnlockedCache();
  if (gate.classList.contains('unlocked') && cache[section] === html) return;
  cache[section] = html;
  saveUnlockedCache(cache);
  if (version) localStorage.setItem(CONTENT_VERSIONS_KEY, JSON.stringify({ ...loadContentVersions(), [section]: version }));
  // Never swap the text under someone who is reading it: the saved copy is
  // new, and they see it the next time the app opens.
  if (gate.classList.contains('unlocked') && typeof currentSection !== 'undefined' && currentSection === Number(section)) return;
  revealModule(gate, html);
}
window.revealModuleFromServer = revealModuleFromServer;

function forgetUnlockedModules(sections) {
  if (!sections.length) return;
  const cache = loadUnlockedCache();
  const versions = loadContentVersions();
  sections.forEach((s) => { delete cache[s]; delete versions[s]; });
  saveUnlockedCache(cache);
  localStorage.setItem(CONTENT_VERSIONS_KEY, JSON.stringify(versions));
  sections.forEach((s) => {
    const gate = document.querySelector('.locked-gate[data-module="' + Number(s) + '"]');
    if (gate) relockModule(gate);
  });
  if (window.renderHomeStats) window.renderHomeStats();
  refreshHomeIfActive();
}
window.forgetUnlockedModules = forgetUnlockedModules;

// Every module saved on this device came from an account, so account.js
// checks them against what the account owns right now. (The name dates
// from when a licence key could also back a cached module.)
function cachedModulesWithoutKey() {
  return Object.keys(loadUnlockedCache()).map(Number);
}
window.cachedModulesWithoutKey = cachedModulesWithoutKey;

// revealModule() already invalidates the Home card grid's cache
// (grid.dataset.built = '0') on every unlock, but invalidating isn't the
// same as re-rendering — if Home happens to be the screen currently on
// screen (index null in the main script's currentSection), its cards
// would otherwise keep showing stale locked/"coming soon" badges until
// the user navigates away and back. currentSection/window.renderHome are
// the main inline script's globals, reachable here since every script on
// this page shares one global scope.
function refreshHomeIfActive() {
  if (typeof currentSection !== 'undefined' && currentSection === null && window.renderHome) {
    window.renderHome();
  }
}

// Buyers unlock by signing in (account.js), with access granted by the
// payment webhook. Licence keys are retired entirely.

function addGlobalLicenseUI() {
  if (!sellsInApp()) return;
  const footer = document.getElementById('accountMount'); // Settings panel, under Your account
  if (!footer || document.getElementById('globalLicenseRow')) return;
  const bundleHref = PURCHASE_LINKS.hrefFor('bundle');
  const buyRow = bundleHref
    ? '<a class="global-buy-link" data-checkout="bundle" href="' + escapeHtml(bundleHref) + '" target="_blank" rel="noopener">💳 Get full access <span class="buy-price" data-price="bundle"></span></a>'
    : '<button class="global-buy-link global-buy-request" type="button" data-checkout="bundle">💳 Purchase Full Access <span class="buy-price" data-price="bundle"></span></button>';
  const row = document.createElement('div');
  row.id = 'globalLicenseRow';
  row.innerHTML = buyRow;
  footer.appendChild(row);
  if (window.MES_PRICING) window.MES_PRICING.fill(row);
  if (!PURCHASE_LINKS.bundle) {
    row.querySelector('.global-buy-request').addEventListener('click', () => {
      if (window.requestPurchaseForModule) window.requestPurchaseForModule('the full MES Architect bundle');
    });
  }
}

// Inserts a "Buy Access" link (or a "contact the seller" fallback if no
// link is configured for this module yet) into a still-locked gate, above
// the "Already bought it? Sign in" prompt.
// Curiosity-hook teaser — a few persuasive lines of real prose, shown
// above the plain buy / sign-in instructions so a prospective
// buyer reads something enticing before the transactional copy, not after.
// Deliberately not written for every module (see module-preview-data.js) —
// only where a genuine hook earns the extra attention above the fold.
function addPreviewHookToGate(gate) {
  if (gate.querySelector('.locked-hook')) return;
  const idx = parseInt(gate.dataset.module, 10);
  const hook = window.MODULE_PREVIEW_HOOK && window.MODULE_PREVIEW_HOOK[idx];
  if (!hook) return;

  const titleEl = gate.querySelector('.locked-title');
  if (!titleEl) return;

  const p = document.createElement('div');
  p.className = 'locked-hook';
  p.textContent = hook;
  titleEl.insertAdjacentElement('afterend', p);
}

// "What's inside" teaser — a few genuine topic bullets pulled from the
// module's real content (see module-preview-data.js), shown under the Buy
// button and above "Already bought it? Sign in". Anchored off .locked-signin
// so it renders correctly whichever of the gate helpers runs first.
function addPreviewTopicsToGate(gate) {
  if (gate.querySelector('.locked-preview-topics')) return;
  const idx = parseInt(gate.dataset.module, 10);
  const topics = window.MODULE_PREVIEW_TOPICS && window.MODULE_PREVIEW_TOPICS[idx];
  if (!topics || !topics.length) return;

  const signIn = gate.querySelector('.locked-signin');
  if (!signIn) return;

  const box = document.createElement('div');
  box.className = 'locked-preview-topics';
  box.innerHTML =
    '<div class="locked-preview-label">🔍 What\'s inside</div>' +
    '<ul class="locked-preview-list">' +
      topics.map((t) => '<li>' + escapeHtml(t) + '</li>').join('') +
    '</ul>';
  // Hook → Buy → What's inside → "Already bought it? Sign in".
  gate.insertBefore(box, signIn);
}

// False only in the Google Play edition (distribution.js): nothing is sold
// in that app, so a locked module just offers sign-in for accounts that
// already have access.
function sellsInApp() {
  return !window.MES_DISTRIBUTION || window.MES_DISTRIBUTION.sellsInApp;
}

function useSignInOnlyGate(gate) {
  const title = gate.querySelector('.locked-title');
  if (title) title.textContent = 'This module is part of the full course';
  const desc = gate.querySelector('.locked-desc');
  if (desc) desc.textContent = 'Already have access? Sign in with your account and it unlocks automatically, on up to 2 devices.';
}

function addBuyLinkToGate(gate) {
  if (!sellsInApp()) { useSignInOnlyGate(gate); return; }
  if (gate.querySelector('.locked-buy-row')) return;
  const idx = parseInt(gate.dataset.module, 10);
  const link = purchaseLinkFor(idx);
  const title = (typeof sectionTitles !== 'undefined' && sectionTitles[idx]) || window.MES_MODULES.label(idx);
  const bundleHref = PURCHASE_LINKS.hrefFor('bundle');
  const row = document.createElement('div');
  row.className = 'locked-buy-row';
  row.innerHTML = (link
    ? '<a class="locked-buy-btn" data-checkout="' + (idx + 1) + '" href="' + escapeHtml(link) + '" target="_blank" rel="noopener">💳 Purchase Access to This Module</a>'
    : '<button class="locked-buy-btn locked-buy-request" type="button" data-checkout="' + (idx + 1) + '">💳 Purchase Access to This Module</button>') +
    '<div class="locked-price"><span data-price="module"></span> <span class="locked-price-off" data-price-badge="module"></span></div>' +
    '<div class="locked-pay-note">🔒 Secure in-app payment by Razorpay</div>' +
    (bundleHref
      ? '<a class="locked-buy-bundle" data-checkout="bundle" href="' + escapeHtml(bundleHref) + '" target="_blank" rel="noopener">or unlock all 17 modules for <span data-price-now="bundle"></span></a>'
      : '<button class="locked-buy-bundle locked-buy-bundle-request" type="button" data-checkout="bundle">or unlock all 17 modules for <span data-price-now="bundle"></span></button>');
  // Hook → Buy → What's inside → "Already bought it? Sign in".
  gate.insertBefore(row, gate.querySelector('.locked-preview-topics') || gate.querySelector('.locked-signin'));
  if (window.MES_PRICING) window.MES_PRICING.fill(row);
  // Reached only when in-app checkout didn't take the click (it's off).
  if (!link) {
    row.querySelector('.locked-buy-request').addEventListener('click', () => {
      if (window.requestPurchaseForModule) window.requestPurchaseForModule(title);
    });
  }
  if (!bundleHref) {
    row.querySelector('.locked-buy-bundle-request').addEventListener('click', () => {
      if (window.requestPurchaseForModule) window.requestPurchaseForModule('the full MES Architect bundle');
    });
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const hasLockedModules = document.querySelector('.locked-gate');
  if (!hasLockedModules) return;

  LEGACY_KEY_STORAGE.forEach((k) => { try { localStorage.removeItem(k); } catch (e) {} });
  addGlobalLicenseUI();

  // Restore anything unlocked in an earlier visit.
  const cache = loadUnlockedCache();
  document.querySelectorAll('.locked-gate').forEach((gate) => {
    const idx = gate.dataset.module;
    if (cache[idx]) revealModule(gate, cache[idx]);
  });

  document.querySelectorAll('.locked-gate:not(.unlocked)').forEach(addPreviewHookToGate);
  document.querySelectorAll('.locked-gate:not(.unlocked)').forEach(addPreviewTopicsToGate);
  document.querySelectorAll('.locked-gate:not(.unlocked)').forEach(addBuyLinkToGate);

  // enhance.js's own DOMContentLoaded handler (which builds the Home stats
  // strip) runs before this one finishes restoring cached-unlocked modules
  // — refresh it now that the true unlock state actually exists.
  updateGlobalBuyRow();
  if (window.renderHomeStats) window.renderHomeStats();
  // The Home card grid was already built once (by the main script's own
  // synchronous INIT block, before this handler had restored anything from
  // cache) — without this, a returning user whose modules were already
  // unlocked in a previous session sees stale "locked"/"coming soon" home
  // cards on launch until they navigate away and back. That first build
  // also ran before this file defined purchaseLinkFor, so its Buy buttons
  // had no checkout links — force one rebuild even if no lock state changed.
  const homeGrid = document.getElementById('homeGrid');
  if (homeGrid) homeGrid.dataset.built = '0';
  refreshHomeIfActive();
});
