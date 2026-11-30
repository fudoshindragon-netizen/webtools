import './style.css';
import { marked } from 'marked';
import { createLicense } from './lib/license.js';
import { createZip } from './lib/zip.js';
import {
  BUILTIN_THEMES,
  buildDocument,
  titleFromMarkdown,
  htmlFileName,
  loadSavedThemes,
  saveTheme,
  deleteTheme,
  sanitizeCss,
} from './lib/themes.js';
import { PRO_PRODUCT_ID, PRO_PURCHASE_URL, PRO_STORAGE_KEY, TOOL_NAME } from './config.js';

// Configure marked
marked.setOptions({
  breaks: true,
  gfm: true,
});

// DOM refs
const mdInput = document.getElementById('md-input');
const htmlOutput = document.getElementById('html-output');
const wordCount = document.getElementById('word-count');
const copyBtn = document.getElementById('copy-html-btn');
const downloadBtn = document.getElementById('download-btn');
const clearBtn = document.getElementById('clear-btn');
const insertSampleBtn = document.getElementById('insert-sample-btn');

// Safe escape for display inside a <code> inside a <pre>
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/**
 * Render markdown → HTML synchronously.
 * We handle errors gracefully: if marked throws, show a helpful message.
 */
function renderMarkdown(text) {
  if (!text || !text.trim()) {
    htmlOutput.innerHTML = '';
    return;
  }

  try {
    const raw = marked.parse(text);
    htmlOutput.innerHTML = raw;
  } catch (err) {
    htmlOutput.innerHTML = `<div class="error">⚠️ Parse error: ${escapeHtml(err.message)}</div>`;
  }
}

/**
 * Count words in the markdown input (approximate).
 */
function updateWordCount(text) {
  const trimmed = text.trim();
  if (!trimmed) {
    wordCount.textContent = '0 words';
    return;
  }
  const words = trimmed.split(/\s+/).filter(Boolean).length;
  wordCount.textContent = `${words} word${words !== 1 ? 's' : ''}`;
}

/**
 * Update everything when the markdown changes.
 */
function handleInput() {
  const text = mdInput.value;
  renderMarkdown(text);
  updateWordCount(text);
}

// ── Event: input ──
mdInput.addEventListener('input', handleInput);

// ── Event: Copy HTML ──
copyBtn.addEventListener('click', async () => {
  const html = htmlOutput.innerHTML;
  if (!html) {
    showToast('Nothing to copy — write some Markdown first!');
    return;
  }

  try {
    // Include a full HTML document for the clipboard
    const fullDoc = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Converted from Markdown</title>
</head>
<body>
${html}
</body>
</html>`;
    await navigator.clipboard.writeText(fullDoc);
    showToast('✅ Full HTML document copied to clipboard!');
  } catch {
    // Fallback: copy just the inner HTML
    try {
      await navigator.clipboard.writeText(html);
      showToast('📋 Copied to clipboard!');
    } catch {
      showToast('❌ Clipboard not available. Try the download button instead.');
    }
  }
});

// ── Event: Download HTML ──
downloadBtn.addEventListener('click', () => {
  const html = htmlOutput.innerHTML;
  if (!html) {
    showToast('Nothing to download — write some Markdown first!');
    return;
  }

  const fullDoc = buildDocument(html);

  downloadBlob(new Blob([fullDoc], { type: 'text/html' }), 'converted.html');

  showToast('⬇️ File downloaded as converted.html');
});

// ── Event: Clear ──
clearBtn.addEventListener('click', () => {
  if (mdInput.value.trim() && !confirm('Clear all your markdown?')) return;
  mdInput.value = '';
  handleInput();
  mdInput.focus();
});

// ── Event: Insert sample ──
const SAMPLE_MD = `# Welcome to Markdown to HTML! 🎉

This is a **live preview** editor. Type on the left, see the result on the right.

## Why use this?

- **Instant conversion** — no server needed, everything runs in your browser
- **Copy as HTML** — grab the full document for your blog, email, or Gumroad listing
- **Download as file** — save a standalone \`.html\` file

## Formatting examples

> "Markdown is the easiest way to write rich content."

### Lists

1. First item
2. Second item
3. Third item

### Code

Inline \`const x = 42;\` looks like this.

And a code block:

\`\`\`javascript
function greet(name) {
  return \`Hello, \${name}! 👋\`;
}
console.log(greet('Creator'));
\`\`\`

### Table

| Feature | Included |
|---------|----------|
| Markdown → HTML | ✅ |
| Copy to clipboard | ✅ |
| Download as file | ✅ |
| Live preview | ✅ |

---

Happy converting! ✨
`;

insertSampleBtn.addEventListener('click', () => {
  // If there's existing content, ask first
  if (mdInput.value.trim() && mdInput.value.trim() !== SAMPLE_MD.trim()) {
    if (!confirm('Replace current content with sample markdown?')) return;
  }
  mdInput.value = SAMPLE_MD;
  handleInput();
});

// ── Toast system ──
function showToast(message) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  document.body.appendChild(el);

  setTimeout(() => {
    el.classList.add('fade-out');
    setTimeout(() => el.remove(), 300);
  }, 2500);
}

// ── Keyboard shortcuts ──
document.addEventListener('keydown', (e) => {
  // Ctrl/Cmd + Shift + C → Copy HTML
  if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'c') {
    e.preventDefault();
    copyBtn.click();
  }
  // Escape → focus the editor
  if (e.key === 'Escape' && document.activeElement !== mdInput) {
    mdInput.focus();
  }
});


// ── File download helper ──
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ══════════════════════ PRO ══════════════════════
const license = createLicense({ productId: PRO_PRODUCT_ID, storageKey: PRO_STORAGE_KEY, toolName: TOOL_NAME });

const proStatus = document.getElementById('pro-status');
const proLocked = document.getElementById('pro-locked');
const proTools = document.getElementById('pro-tools');
const proSaleNote = document.getElementById('pro-sale-note');
const proKey = document.getElementById('pro-key');
const proUnlockBtn = document.getElementById('pro-unlock-btn');
const proBuyLink = document.getElementById('pro-buy-link');
const proMsg = document.getElementById('pro-msg');
const themeSelect = document.getElementById('theme-select');
const customCss = document.getElementById('custom-css');
const themeName = document.getElementById('theme-name');

function requirePro() {
  if (license.isUnlocked()) return true;
  showToast('🔒 That is a Pro feature. Pro is locked on this browser.');
  refreshProUi();
  return false;
}

function populateThemes() {
  const current = themeSelect.value;
  themeSelect.innerHTML = '';
  const add = (value, label) => {
    const o = document.createElement('option');
    o.value = value;
    o.textContent = label;
    themeSelect.appendChild(o);
  };
  for (const [id, t] of Object.entries(BUILTIN_THEMES)) add(`builtin:${id}`, t.name);
  add('custom', 'Custom CSS (below)');
  for (const t of loadSavedThemes()) add(`saved:${t.name}`, `Saved: ${t.name}`);
  if ([...themeSelect.options].some((o) => o.value === current)) themeSelect.value = current;
}

function selectedCss() {
  const v = themeSelect.value || 'builtin:clean';
  if (v === 'custom') return sanitizeCss(customCss.value) || BUILTIN_THEMES.clean.css;
  if (v.startsWith('saved:')) {
    const t = loadSavedThemes().find((x) => x.name === v.slice(6));
    return t ? t.css : BUILTIN_THEMES.clean.css;
  }
  const t = BUILTIN_THEMES[v.slice(8)];
  return t ? t.css : BUILTIN_THEMES.clean.css;
}

function refreshProUi() {
  const unlocked = license.isUnlocked();
  proStatus.textContent = unlocked ? 'Unlocked' : license.configured ? 'Locked' : 'Not on sale yet';
  proStatus.className = `pro-status ${unlocked ? 'pro-status-on' : 'pro-status-locked'}`;
  proLocked.classList.toggle('hidden', unlocked);
  proTools.classList.toggle('hidden', !unlocked);
  proSaleNote.textContent = license.configured
    ? 'Already bought Pro? Paste the license key from your Gumroad receipt.'
    : 'Pro is built but not on sale yet. There is nothing to buy and no key can unlock it today.';
  if (license.configured && PRO_PURCHASE_URL) {
    proBuyLink.href = PRO_PURCHASE_URL;
    proBuyLink.classList.remove('hidden');
  } else {
    proBuyLink.classList.add('hidden');
  }
  if (unlocked) populateThemes();
}

proUnlockBtn.addEventListener('click', async () => {
  proUnlockBtn.disabled = true;
  proMsg.textContent = 'Checking…';
  const result = await license.verify(proKey.value);
  proMsg.textContent = result.message;
  proMsg.dataset.status = result.status;
  proUnlockBtn.disabled = false;
  if (result.status === 'valid') proKey.value = '';
  refreshProUi();
});

document.getElementById('pro-forget-btn').addEventListener('click', () => {
  license.clear();
  proMsg.textContent = 'License key removed from this browser. Pro is locked.';
  refreshProUi();
});

document.getElementById('pro-download-btn').addEventListener('click', () => {
  if (!requirePro()) return;
  const html = htmlOutput.innerHTML;
  if (!html) return showToast('Nothing to download — write some Markdown first!');
  const doc = buildDocument(html, { title: titleFromMarkdown(mdInput.value), css: selectedCss() });
  downloadBlob(new Blob([doc], { type: 'text/html' }), 'converted.html');
  showToast('⬇️ Themed file downloaded as converted.html');
});

document.getElementById('pro-print-btn').addEventListener('click', () => {
  if (!requirePro()) return;
  const html = htmlOutput.innerHTML;
  if (!html) return showToast('Nothing to print — write some Markdown first!');
  const doc = buildDocument(html, { title: titleFromMarkdown(mdInput.value), css: selectedCss(), print: true });
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.setAttribute('sandbox', 'allow-modals allow-same-origin');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(frame);
  frame.srcdoc = doc;
  frame.onload = () => {
    try {
      frame.contentWindow.focus();
      frame.contentWindow.print();
    } finally {
      setTimeout(() => frame.remove(), 60000);
    }
  };
  showToast('🖨️ Print dialog opened — choose “Save as PDF” to get a PDF.');
});

document.getElementById('save-theme-btn').addEventListener('click', () => {
  if (!requirePro()) return;
  try {
    saveTheme(themeName.value, customCss.value);
    populateThemes();
    themeSelect.value = `saved:${themeName.value.trim().slice(0, 40)}`;
    showToast('💾 Theme saved in this browser');
  } catch (e) {
    showToast(`⚠️ ${e.message}`);
  }
});

document.getElementById('delete-theme-btn').addEventListener('click', () => {
  if (!requirePro()) return;
  const v = themeSelect.value;
  if (!v.startsWith('saved:')) return showToast('Pick a saved theme in the Theme menu first.');
  deleteTheme(v.slice(6));
  populateThemes();
  showToast('Theme deleted');
});

themeSelect.addEventListener('change', () => {
  if (themeSelect.value.startsWith('saved:')) {
    const t = loadSavedThemes().find((x) => x.name === themeSelect.value.slice(6));
    if (t) {
      customCss.value = t.css;
      themeName.value = t.name;
    }
  }
});

document.getElementById('batch-btn').addEventListener('click', async () => {
  if (!requirePro()) return;
  const files = [...(document.getElementById('batch-input').files || [])];
  if (!files.length) return showToast('Pick one or more .md files first.');
  if (files.length > 200) return showToast('Up to 200 files per batch, please.');
  const css = selectedCss();
  const used = new Set();
  const out = [];
  for (const f of files) {
    const md = await f.text();
    const body = marked.parse(md);
    out.push({ name: htmlFileName(f.name, used), content: buildDocument(body, { title: titleFromMarkdown(md, f.name), css }) });
  }
  downloadBlob(new Blob([createZip(out)], { type: 'application/zip' }), 'markdown-to-html-batch.zip');
  showToast(`📦 ${out.length} file${out.length === 1 ? '' : 's'} converted into markdown-to-html-batch.zip`);
});

refreshProUi();

// ── Init ──
handleInput();
mdInput.focus();
console.log('📝 Markdown to HTML Converter loaded. Happy converting!');
