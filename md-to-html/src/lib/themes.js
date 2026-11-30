// Export themes. "clean" is the free default (same look the free download always had).
// The others, plus custom CSS and saved themes, are Pro.

export const BUILTIN_THEMES = {
  clean: {
    name: 'Clean (free)',
    pro: false,
    css: `body{font-family:system-ui,-apple-system,sans-serif;max-width:800px;margin:40px auto;padding:0 20px;line-height:1.7;color:#1a1a2e}
h1,h2,h3{color:#0f0f23}
code{background:#f0f0f5;padding:2px 6px;border-radius:4px;font-size:.9em}
pre{background:#f0f0f5;padding:16px;border-radius:8px;overflow-x:auto}
pre code{background:none;padding:0}
blockquote{border-left:3px solid #6366f1;margin-left:0;padding-left:16px;color:#555}
img{max-width:100%}
table{border-collapse:collapse}th,td{border:1px solid #ddd;padding:6px 10px}`,
  },
  serif: {
    name: 'Book serif',
    pro: true,
    css: `body{font-family:Georgia,'Times New Roman',serif;max-width:680px;margin:48px auto;padding:0 24px;line-height:1.8;color:#222;font-size:18px}
h1,h2,h3{font-weight:normal;letter-spacing:.01em}h1{font-size:2.2em;border-bottom:1px solid #ccc;padding-bottom:.2em}
code{font-family:ui-monospace,monospace;background:#f5f2ea;padding:1px 5px;border-radius:3px;font-size:.85em}
pre{background:#f5f2ea;padding:16px;overflow-x:auto}pre code{background:none;padding:0}
blockquote{font-style:italic;border-left:2px solid #999;margin-left:0;padding-left:18px;color:#555}
img{max-width:100%}table{border-collapse:collapse}th,td{border-bottom:1px solid #ccc;padding:6px 10px}`,
  },
  dark: {
    name: 'Dark',
    pro: true,
    css: `body{font-family:system-ui,-apple-system,sans-serif;max-width:800px;margin:0 auto;padding:40px 20px;line-height:1.7;color:#d4d7e0;background:#12141b}
h1,h2,h3{color:#fff}a{color:#8b9cff}
code{background:#232634;padding:2px 6px;border-radius:4px;font-size:.9em}
pre{background:#1b1e29;padding:16px;border-radius:8px;overflow-x:auto}pre code{background:none;padding:0}
blockquote{border-left:3px solid #8b9cff;margin-left:0;padding-left:16px;color:#a0a4b4}
img{max-width:100%}table{border-collapse:collapse}th,td{border:1px solid #333;padding:6px 10px}`,
  },
  newsletter: {
    name: 'Newsletter',
    pro: true,
    css: `body{font-family:Helvetica,Arial,sans-serif;max-width:600px;margin:24px auto;padding:24px;line-height:1.6;color:#333;background:#fff;border:1px solid #eee}
h1{font-size:28px;color:#111;margin-top:0}h2{font-size:21px;color:#111}h3{font-size:17px}
a{color:#0b6bcb}code{background:#f4f4f4;padding:1px 4px;font-size:.9em}
pre{background:#f4f4f4;padding:12px;overflow-x:auto}pre code{background:none;padding:0}
blockquote{border-left:4px solid #0b6bcb;margin:0;padding:4px 16px;background:#f7fbff}
img{max-width:100%;height:auto}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ddd;padding:6px}`,
  },
};

export const PRINT_CSS = `@media print{body{max-width:none;margin:0;padding:0;background:#fff!important;color:#000!important;border:none}
a{color:#000;text-decoration:underline}pre,blockquote,table,img{page-break-inside:avoid}h1,h2,h3{page-break-after:avoid}}
@page{margin:18mm}`;

/** Strip anything that could close the <style> element. */
export function sanitizeCss(css) {
  return String(css || '').replace(/<\/?\s*style/gi, '').replace(/<\/?\s*script/gi, '');
}

export function escapeHtmlText(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/**
 * Build a full standalone HTML document.
 * @param {string} bodyHtml
 * @param {{title?:string, css?:string, print?:boolean}} opts
 */
export function buildDocument(bodyHtml, { title = 'Converted from Markdown', css = BUILTIN_THEMES.clean.css, print = false } = {}) {
  const styles = sanitizeCss(css) + (print ? '\n' + PRINT_CSS : '');
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtmlText(title)}</title>
  <style>
${styles}
  </style>
</head>
<body>
${bodyHtml}
</body>
</html>`;
}

/** First "# Heading" in the markdown, else a fallback. */
export function titleFromMarkdown(md, fallback = 'Converted from Markdown') {
  const m = /^#\s+(.+)$/m.exec(String(md || ''));
  return m ? m[1].trim().slice(0, 120) : fallback;
}

/** "My Notes.md" -> "My Notes.html"; dedupes against a Set of used names. */
export function htmlFileName(mdName, used = new Set()) {
  let base = String(mdName || 'file').replace(/\.(md|markdown|mdown|txt)$/i, '').replace(/[\\/:*?"<>|]+/g, '-').trim() || 'file';
  let name = `${base}.html`;
  let i = 2;
  while (used.has(name.toLowerCase())) name = `${base}-${i++}.html`;
  used.add(name.toLowerCase());
  return name;
}

// ── Saved custom themes (Pro) ──
export const SAVED_THEMES_KEY = 'mvl.md-to-html.saved-themes.v1';

export function loadSavedThemes(storage = globalThis.localStorage) {
  try {
    const v = JSON.parse(storage?.getItem(SAVED_THEMES_KEY) || '[]');
    return Array.isArray(v) ? v.filter((t) => t && typeof t.name === 'string' && typeof t.css === 'string') : [];
  } catch {
    return [];
  }
}

export function saveTheme(name, css, storage = globalThis.localStorage) {
  const clean = String(name || '').trim().slice(0, 40);
  if (!clean) throw new Error('Give the theme a name.');
  const list = loadSavedThemes(storage).filter((t) => t.name !== clean);
  list.push({ name: clean, css: sanitizeCss(css) });
  storage?.setItem(SAVED_THEMES_KEY, JSON.stringify(list.slice(-20)));
  return list;
}

export function deleteTheme(name, storage = globalThis.localStorage) {
  const list = loadSavedThemes(storage).filter((t) => t.name !== name);
  storage?.setItem(SAVED_THEMES_KEY, JSON.stringify(list));
  return list;
}
