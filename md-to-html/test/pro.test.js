import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createZip, crc32 } from '../src/lib/zip.js';
import { BUILTIN_THEMES, buildDocument, sanitizeCss, titleFromMarkdown, htmlFileName, saveTheme, loadSavedThemes, deleteTheme } from '../src/lib/themes.js';

function memStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

test('crc32 matches known value', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
});

test('createZip output is a valid archive that unzip can extract', () => {
  const files = [
    { name: 'a.html', content: '<h1>A</h1>' },
    { name: 'notes é.html', content: '<p>ünïcödé</p>' },
  ];
  const dir = mkdtempSync(join(tmpdir(), 'zip-'));
  const zipPath = join(dir, 'out.zip');
  writeFileSync(zipPath, createZip(files));
  const py = `import zipfile,sys,json\nz=zipfile.ZipFile(sys.argv[1])\nassert z.testzip() is None\nprint(json.dumps({n:z.read(n).decode() for n in z.namelist()}))`;
  const out = JSON.parse(execFileSync('python3', ['-c', py, zipPath]).toString());
  assert.deepEqual(out, { 'a.html': '<h1>A</h1>', 'notes é.html': '<p>ünïcödé</p>' });
});

test('free default theme is the only non-Pro theme; there are 3 Pro themes', () => {
  const free = Object.entries(BUILTIN_THEMES).filter(([, t]) => !t.pro).map(([id]) => id);
  assert.deepEqual(free, ['clean']);
  assert.equal(Object.values(BUILTIN_THEMES).filter((t) => t.pro).length, 3);
});

test('buildDocument embeds css, escapes title, adds print css only when asked', () => {
  const d = buildDocument('<p>x</p>', { title: '<b>T</b>', css: 'body{color:red}' });
  assert.match(d, /<title>&lt;b&gt;T&lt;\/b&gt;<\/title>/);
  assert.match(d, /body\{color:red\}/);
  assert.doesNotMatch(d, /@media print/);
  assert.match(buildDocument('<p>x</p>', { print: true }), /@media print/);
});

test('sanitizeCss cannot break out of the style tag', () => {
  const s = sanitizeCss('body{} </style><script>alert(1)</script>');
  assert.doesNotMatch(s, /<\/style/i);
  assert.doesNotMatch(s, /<script/i);
});

test('titleFromMarkdown and htmlFileName', () => {
  assert.equal(titleFromMarkdown('intro\n# My Doc\n## sub'), 'My Doc');
  assert.equal(titleFromMarkdown('no heading', 'f.md'), 'f.md');
  const used = new Set();
  assert.equal(htmlFileName('Notes.md', used), 'Notes.html');
  assert.equal(htmlFileName('notes.markdown', used), 'notes-2.html');
  assert.equal(htmlFileName('a/b:c.md', used), 'a-b-c.html');
});

test('saved themes round-trip, replace by name, delete', () => {
  const s = memStorage();
  saveTheme('Mine', 'body{color:blue}', s);
  saveTheme('Mine', 'body{color:green}', s);
  saveTheme('Other', 'p{}', s);
  assert.deepEqual(loadSavedThemes(s).map((t) => t.name), ['Mine', 'Other']);
  assert.equal(loadSavedThemes(s)[0].css, 'body{color:green}');
  deleteTheme('Mine', s);
  assert.deepEqual(loadSavedThemes(s).map((t) => t.name), ['Other']);
  assert.throws(() => saveTheme('  ', 'x', s));
});

test('built page: Pro tools start hidden, no buy link target, no store-root Gumroad link, no price buttons', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="pro-tools" class="pro-tools hidden"/);
  assert.match(html, /id="pro-buy-link" class="btn btn-small btn-pro hidden"[^>]*href="#"/);
  assert.doesNotMatch(html, /href="https:\/\/microventurelabs\.gumroad\.com"/);
  assert.doesNotMatch(html, /Upgrade — \$/);
});
