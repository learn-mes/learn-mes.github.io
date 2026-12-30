// ══════════════════════════════════════════
// TRANSLATE.JS — module content translation, pre-translated ahead of time.
// Every module/language pair is generated offline (scripts/generate-
// translations.js, kept privately in content/translations/) and served by
// the backend only to accounts that own the module, the same way the
// English content is (GET /api/modules/:n/translations/:lang via
// account.js). Nothing translated ships in the public bundle.
//
// The dropdown only offers a language once every block is covered (per the
// hashes-only manifest) and the module is owned; a block whose English text
// changed after its translation was generated (hash mismatch) simply stays
// in English and is reported. There is no live machine-translation fallback.
//
// Only touches .section-header (always plaintext, shown even for locked
// modules) to inject the controls — never modifies encrypt-modules.js or
// requires re-encrypting anything.
// ══════════════════════════════════════════

// The curated "best 6" — kept in sync with PRETRANSLATED_LANGUAGE_CODES
// below, since a language with no pretranslated coverage can never
// actually appear in the (real, post-unlock-rebuilt) dropdown anyway.
const TRANSLATE_LANGUAGES = [
  'Mandarin Chinese', 'Japanese', 'German', 'Korean', 'Italian', 'French'
];

// Maps a browser/device locale's primary subtag (the "de" in "de-DE") to
// one of the languages already offered above, so the dropdown starts on
// whatever the device is already set to instead of always defaulting to
// the placeholder. Falls back to leaving the default selection alone
// (English devices, or a locale not in the list above).
const DEVICE_LANGUAGE_MAP = {
  fr: 'French', de: 'German', it: 'Italian',
  zh: 'Mandarin Chinese', ja: 'Japanese', ko: 'Korean'
};

function detectDeviceTranslateDefault() {
  const locale = (navigator.language || navigator.userLanguage || '').toLowerCase();
  const primary = locale.split('-')[0];
  const matched = DEVICE_LANGUAGE_MAP[primary];
  return TRANSLATE_LANGUAGES.includes(matched) ? matched : null;
}

// sectionIdx -> Map(cardElement -> original innerHTML), so "Show Original"
// can restore exactly what was there before translating.
const translateOriginals = {};

// Only languages scripts/generate-translations.js has actually produced
// static content for — anything else is simply never offered.
const PRETRANSLATED_LANGUAGE_CODES = {
  'Mandarin Chinese': 'zh', Japanese: 'ja', German: 'de',
  Korean: 'ko', Italian: 'it', French: 'fr'
};

// Mirrors scripts/generate-translations.js's textContentApprox()+contentHash()
// exactly (tag-strip, common-entity-decode, whitespace-collapse, then
// SHA-256 → base64 → first 16 chars) — element.textContent already gives
// the tag-stripped, entity-decoded text natively, so only the whitespace
// normalization needs doing here before hashing.
async function contentHashBrowser(text) {
  const enc = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', enc);
  const bytes = new Uint8Array(digest);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).slice(0, 16);
}

// Every direct child of a module's content container is one translatable
// unit — concept cards, but also headings, intro paragraphs, diagrams,
// tables, and accordions that sit alongside them. Locked modules keep
// their content as ciphertext on .locked-gate until unlock, so this only
// finds real blocks post-unlock; the free module (index 0) has no
// .locked-gate/.unlocked-content wrapper at all, so it falls back to the
// section itself, with the always-visible .section-header excluded (that
// header is shown pre-purchase for paid modules too and is handled, if
// ever, as a separate concern from body content).
function getTranslatableBlocks(section) {
  const container = section.querySelector('.unlocked-content') || section;
  // .section-pager is app.js's runtime prev/next nav, never authored content.
  // .diagram-expand is diagram-viewer.js's runtime "Full view" button.
  // .story-part is the story chapter around the module, English for now.
  return Array.from(container.children).filter((el) => !el.classList.contains('section-header') &&
    !el.classList.contains('licensee-mark') && !el.classList.contains('section-pager') &&
    !el.classList.contains('diagram-expand') && !el.classList.contains('story-part'));
}

// enhance.js's injectStars() appends a .star-btn bookmark toggle inside
// every card after unlock — real DOM content, but never part of the
// stored encrypted plaintext scripts/generate-translations.js hashed.
// Comparing against it directly would make every block look "changed"
// permanently, so hash a clone with those runtime-injected buttons
// removed instead — the check then reflects only the actual authored
// content, matching what generation hashed.
async function hashBlockElement(el) {
  const clone = el.cloneNode(true);
  clone.querySelectorAll('.star-btn, .diagram-expand').forEach((btn) => btn.remove());
  const text = clone.textContent.replace(/\s+/g, ' ').trim();
  return contentHashBrowser(text);
}

// This block's translation, as served by the API for an owned module
// (account.js caches one fetch per module/language). Returns the translated
// HTML, or null if it isn't covered or the block's English text has changed
// since the translation was generated — the hash guards against ever
// showing a stale translation of edited content. On null the caller leaves
// that block in English.
async function tryPretranslatedBlock(idx, blockPosition, blockEl, language) {
  const langCode = PRETRANSLATED_LANGUAGE_CODES[language];
  if (!langCode || !window.MESAccount || !window.MESAccount.ownsSection(idx)) return null;
  const blocks = await window.MESAccount.translation(idx, langCode).catch(() => null);
  const served = blocks && blocks[blockPosition];
  if (!served || (await hashBlockElement(blockEl)) !== served.hash) return null;
  return served.html;
}

// A language is only offered for THIS module if every single block has a
// matching, non-stale pretranslated entry — no partial "3 kept in
// English" surprises from the dropdown. Modules with no (or incomplete)
// pretranslated coverage simply don't list that language.
//
// Reads the hashes-only manifest (window.PRETRANSLATED_MANIFEST, ~10 KB,
// loaded eagerly) rather than the full per-language ciphertext files, so
// deciding the dropdown never triggers a multi-MB download. Manifest shape
// is { langCode: { moduleIdx: [hash, hash, ...] } }.
//
// It also requires the module to be owned by the signed-in account — only
// then does the API serve its translations. A module shown from this
// device's offline cache before the account check finishes (or while
// offline) can't be translated yet; hasAccess is surfaced separately so
// refreshTranslateLockUI can say "sign in" instead of "not available yet".
async function getFullyCoveredLanguages(idx, blocks) {
  const covered = [];
  // The free trial module has no .locked-gate at all and needs no account.
  const section = document.getElementById('sec-' + idx);
  const isFreeModule = !!section && !section.querySelector('.locked-gate');
  const hasAccess = isFreeModule || !!(window.MESAccount && window.MESAccount.ownsSection(idx));
  if (!hasAccess) return { covered, hasAccess };
  const manifest = window.PRETRANSLATED_MANIFEST || {};
  for (const [language, langCode] of Object.entries(PRETRANSLATED_LANGUAGE_CODES)) {
    const hashes = manifest[langCode] && manifest[langCode][idx];
    if (!hashes || hashes.length !== blocks.length) continue;
    let allMatch = true;
    for (let i = 0; i < blocks.length; i++) {
      const hash = await hashBlockElement(blocks[i]);
      if (hash !== hashes[i]) { allMatch = false; break; }
    }
    if (allMatch) covered.push(language);
  }
  return { covered, hasAccess };
}

function addTranslateControlsToModules() {
  const deviceDefault = detectDeviceTranslateDefault();

  for (let idx = 0; idx <= 15; idx++) {
    const section = document.getElementById('sec-' + idx);
    if (!section) continue;
    const header = section.querySelector('.section-header');
    if (!header || header.querySelector('.translate-controls')) continue;

    const box = document.createElement('div');
    box.className = 'translate-controls';
    box.innerHTML =
      '<select class="quiz-select translate-lang-select" aria-label="Translation language">' +
        '<option value=""' + (deviceDefault ? '' : ' selected') + '>🌐 Choose a language…</option>' +
        TRANSLATE_LANGUAGES.map((lang) =>
          '<option value="' + lang + '"' + (lang === deviceDefault ? ' selected' : '') + '>' + lang + '</option>'
        ).join('') +
      '</select>' +
      '<button class="translate-btn">🌐 Translate</button>' +
      '<button class="translate-revert-btn" style="display:none">↺ Show Original</button>' +
      '<span class="translate-status" role="status"></span>';
    header.appendChild(box);

    box.querySelector('.translate-btn').addEventListener('click', () => translateModule(idx));
    box.querySelector('.translate-revert-btn').addEventListener('click', () => revertModuleTranslation(idx));
    refreshTranslateLockUI(idx);
  }
}
window.addTranslateControlsToModules = addTranslateControlsToModules;

// Keeps the translate controls looking (and behaving) consistent with every
// other locked-module control on the page — dimmed/disabled until unlock,
// instead of looking fully live and only failing after a click into
// translateModule()'s own stillLocked check. Exposed so license.js's
// revealModule() can call it again the moment a module unlocks mid-session,
// since addTranslateControlsToModules() only ever builds each section's box
// once (on page load).
//
// Also where the language dropdown gets (re)built for real: a still-locked
// module has no real DOM content to check coverage against (ciphertext
// only), so the options list can only be computed once revealModule() has
// populated .unlocked-content — this runs on every unlock for exactly
// that reason.
function refreshTranslateLockUI(idx) {
  const section = document.getElementById('sec-' + idx);
  const box = section && section.querySelector('.translate-controls');
  if (!box) return;
  const locked = !!section.querySelector('.locked-gate:not(.unlocked)');
  const select = box.querySelector('.translate-lang-select');
  const btn = box.querySelector('.translate-btn');
  const statusEl = box.querySelector('.translate-status');

  if (locked) {
    // Nothing to translate yet, so the controls stay out of the way of
    // the module's lock screen; they appear once it unlocks.
    box.hidden = true;
    select.disabled = true;
    btn.disabled = true;
    btn.title = 'Unlock this module first, then translate it.';
    statusEl.textContent = '🔒 Unlock to translate';
    return;
  }

  const blocks = getTranslatableBlocks(section);
  getFullyCoveredLanguages(idx, blocks).then(({ covered: languages, hasAccess }) => {
    const deviceDefault = detectDeviceTranslateDefault();
    // Nothing translated for this module (e.g. the free Module 1): hide the
    // controls rather than show a dropdown that can never be used.
    box.hidden = !languages.length && hasAccess;
    if (box.hidden) return;
    if (!languages.length) {
      const needsAccount = !hasAccess;
      select.innerHTML = '<option value="">' +
        (needsAccount ? 'Sign in to enable translation' : 'No languages available yet') +
        '</option>';
      select.disabled = true;
      btn.disabled = true;
      btn.title = needsAccount
        ? 'Translations come from your account — sign in (⚙️ Settings → Your account), or reconnect if you’re offline.'
        : 'Translation for this module isn’t ready yet — check back in a future update.';
      statusEl.textContent = '';
      return;
    }
    select.innerHTML =
      '<option value="">🌐 Choose a language…</option>' +
      languages.map((lang) =>
        '<option value="' + lang + '"' + (lang === deviceDefault ? ' selected' : '') + '>' + lang + '</option>'
      ).join('');
    select.disabled = false;
    btn.disabled = false;
    btn.title = '';
    statusEl.textContent = '';
  });
}
window.refreshTranslateLockUI = refreshTranslateLockUI;

async function translateModule(idx) {
  const section = document.getElementById('sec-' + idx);
  const statusEl = section.querySelector('.translate-status');
  const translateBtn = section.querySelector('.translate-btn');
  const revertBtn = section.querySelector('.translate-revert-btn');

  const stillLocked = section.querySelector('.locked-gate:not(.unlocked)');
  if (stillLocked) {
    statusEl.textContent = 'Unlock this module first, then translate it.';
    return;
  }

  const blocks = getTranslatableBlocks(section);
  if (!blocks.length) {
    statusEl.textContent = 'Nothing to translate in this module yet.';
    return;
  }

  const language = section.querySelector('.translate-lang-select').value;
  if (!language) {
    statusEl.textContent = 'Pick a language first.';
    return;
  }
  if (!translateOriginals[idx]) translateOriginals[idx] = new Map();
  const originals = translateOriginals[idx];

  translateBtn.disabled = true;
  let translatedCount = 0;
  let failedCount = 0;

  // Fetch this module's translation once, up front, so a network problem is
  // reported as one clear message instead of every block "staying in
  // English". account.js caches it, so the block loop below reuses it.
  const langCode = PRETRANSLATED_LANGUAGE_CODES[language];
  statusEl.textContent = 'Loading ' + language + ' translation…';
  try {
    if (!langCode || !window.MESAccount) throw new Error('unavailable');
    await window.MESAccount.translation(idx, langCode);
  } catch (e) {
    statusEl.textContent = 'Couldn’t load the ' + language + ' translation — check your connection and try again.';
    translateBtn.disabled = false;
    return;
  }

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (!originals.has(block)) originals.set(block, block.innerHTML);

    statusEl.textContent = 'Translating ' + (i + 1) + ' of ' + blocks.length + ' to ' + language + '…';
    const pretranslated = await tryPretranslatedBlock(idx, i, block, language).catch(() => null);
    if (pretranslated) {
      block.innerHTML = window.neutralizeInlineHandlers(pretranslated);
      if (window.hideLabelSlashes) window.hideLabelSlashes(block);
      translatedCount++;
      continue;
    }

    // Every offered language is fully pre-translated (getFullyCoveredLanguages
    // gates the dropdown on that AND ownership), so reaching here means
    // this one block's English text changed since the pre-translation was
    // generated — its hash no longer matches. There used to be a live Groq
    // API fallback here, but it was unreliable (rate limits, truncated
    // responses on big deep-dive cards) and is no longer needed now that
    // coverage is comprehensive — leave the block in English and report it.
    failedCount++;
  }

  statusEl.textContent = failedCount
    ? 'Translated ' + translatedCount + ' of ' + blocks.length + ' — ' + failedCount +
      ' block' + (failedCount === 1 ? '' : 's') + ' changed since translation and stayed in English.'
    : 'Translated all ' + translatedCount + ' to ' + language + '.' + (section.querySelector('.story-part') ? ' The story chapter stays in English for now.' : '');
  translateBtn.disabled = false;
  revertBtn.style.display = '';
}

function revertModuleTranslation(idx) {
  const originals = translateOriginals[idx];
  if (!originals) return;
  originals.forEach((html, card) => { card.innerHTML = html; if (window.hideLabelSlashes) window.hideLabelSlashes(card); });

  const section = document.getElementById('sec-' + idx);
  section.querySelector('.translate-revert-btn').style.display = 'none';
  section.querySelector('.translate-status').textContent = '';
}

document.addEventListener('DOMContentLoaded', addTranslateControlsToModules);
