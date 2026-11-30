import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateProTitles, PRO_TITLE_TEMPLATES, thumbnailTips, buildCsv, csvField } from '../src/lib/pro.js';

test('Pro generates exactly 50 unique titles, stable order, with lengths', () => {
  assert.ok(PRO_TITLE_TEMPLATES.length >= 50);
  const a = generateProTitles('Keto diet');
  assert.equal(a.length, 50);
  assert.equal(new Set(a.map((t) => t.title)).size, 50);
  assert.deepEqual(a, generateProTitles('Keto diet'));
  for (const t of a) {
    assert.ok(t.title.includes('Keto diet'));
    assert.equal(t.length, [...t.title].length);
    assert.equal(t.fitsSearch, t.length <= 60);
  }
  assert.deepEqual(generateProTitles('   '), []);
});

test('thumbnail tips: known niche, unknown falls back to default, palettes are hex', () => {
  const g = thumbnailTips('gaming');
  assert.equal(g.niche, 'gaming');
  assert.equal(g.palette.length, 3);
  for (const h of g.palette) assert.match(h, /^#[0-9A-F]{6}$/i);
  assert.ok(g.tips.length >= 4);
  assert.equal(thumbnailTips('nope').niche, 'default');
});

test('CSV: header, quoting, formula injection neutralised', () => {
  assert.equal(csvField('a,b'), '"a,b"');
  assert.equal(csvField('say "hi"'), '"say ""hi"""');
  assert.equal(csvField('=HYPERLINK("x")'), `"'=HYPERLINK(""x"")"`);
  const csv = buildCsv('Topic', generateProTitles('Topic'), [{ tag: 'tips', volume: '1M' }]);
  const lines = csv.trim().split('\r\n');
  assert.equal(lines[0], 'type,text,characters,fits_60_char_search,topic');
  assert.equal(lines.length, 1 + 50 + 1);
  assert.match(lines.at(-1), /^hashtag,#tips,5,,Topic$/);
  assert.doesNotMatch(csv, /1M/); // unverified volume numbers are not exported
});

test('page: Pro tools start hidden, no store-root Gumroad link, no price buttons', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="pro-tools" class="pro-tools hidden"/);
  assert.doesNotMatch(html, /href="https:\/\/microventurelabs\.gumroad\.com"/);
  assert.doesNotMatch(html, /Upgrade — \$/);
});
