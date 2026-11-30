// Pro features for the YouTube Title Optimizer. Pure functions, no DOM, no network.

// 50+ title patterns. The free tool shows 5 random picks; Pro lists 50 at once.
export const PRO_TITLE_TEMPLATES = [
  (t) => `${t}: The Complete Guide for Beginners`,
  (t) => `5 ${t} Tips You Wish You Knew Sooner`,
  (t) => `I Tried ${t} for 30 Days — Here's What Happened`,
  (t) => `The Ultimate ${t} Tutorial (2026 Update)`,
  (t) => `${t} Explained in 10 Minutes`,
  (t) => `How to Master ${t} in 2026`,
  (t) => `10 ${t} Hacks That Actually Work`,
  (t) => `${t} for Beginners: Start Here`,
  (t) => `Why Everyone Is Talking About ${t}`,
  (t) => `The Truth About ${t} — What Nobody Tells You`,
  (t) => `${t}: 3 Common Mistakes to Avoid`,
  (t) => `How I Make Money with ${t}`,
  (t) => `${t} vs the Alternatives: Which Is Better?`,
  (t) => `Top 7 ${t} Tools You Need to Try`,
  (t) => `${t} Made Simple: A Step-by-Step Guide`,
  (t) => `Don't Start ${t} Until You Watch This`,
  (t) => `The #1 Secret to ${t} Success`,
  (t) => `${t} for Experts: Advanced Techniques`,
  (t) => `Is ${t} Worth It in 2026? An Honest Review`,
  (t) => `Stop Making These ${t} Mistakes`,
  (t) => `${t} in 60 Seconds`,
  (t) => `Beginner vs Pro: ${t} Side by Side`,
  (t) => `What I Wish I Knew Before Starting ${t}`,
  (t) => `${t} on a Budget: What Actually Matters`,
  (t) => `The Fastest Way to Learn ${t}`,
  (t) => `${t} Myths, Busted`,
  (t) => `My Honest ${t} Routine (Day in the Life)`,
  (t) => `${t}: Everything You Need to Know`,
  (t) => `How to Get Started with ${t} Today`,
  (t) => `${t} Q&A: Your Top Questions Answered`,
  (t) => `I Asked Experts About ${t} — Here's What They Said`,
  (t) => `The Lazy Person's Guide to ${t}`,
  (t) => `${t} Checklist: Don't Skip Step 4`,
  (t) => `How ${t} Changed My Life`,
  (t) => `${t} Before and After`,
  (t) => `Rating Every ${t} Tip I Found Online`,
  (t) => `The Only ${t} Video You Need`,
  (t) => `${t}: Week 1 Results`,
  (t) => `Watch This Before You Try ${t}`,
  (t) => `${t} Tier List (2026)`,
  (t) => `Why Your ${t} Isn't Working (and How to Fix It)`,
  (t) => `${t} for Busy People`,
  (t) => `I Spent $0 on ${t} — Here's How`,
  (t) => `${t}: The Mistake That Cost Me Months`,
  (t) => `Simple ${t} Setup That Actually Works`,
  (t) => `${t} Deep Dive: How It Really Works`,
  (t) => `Answering the Internet's Biggest ${t} Questions`,
  (t) => `${t} Trends to Watch This Year`,
  (t) => `From Zero to Confident: ${t}`,
  (t) => `${t} Hacks Nobody Talks About`,
  (t) => `Reacting to My First ${t} Attempt`,
  (t) => `${t}: What Works in 2026 (and What Doesn't)`,
];

export const PRO_TITLE_COUNT = 50;

/** Up to `count` unique titles, in a stable order (no randomness), with length info. */
export function generateProTitles(topic, count = PRO_TITLE_COUNT) {
  const t = String(topic || '').trim();
  if (!t) return [];
  const seen = new Set();
  const out = [];
  for (const tpl of PRO_TITLE_TEMPLATES) {
    if (out.length >= count) break;
    const title = tpl(t);
    if (seen.has(title)) continue;
    seen.add(title);
    out.push({ title, length: [...title].length, fitsSearch: [...title].length <= 60 });
  }
  return out;
}

// Thumbnail colour guidance per niche. General design guidance, not measured data.
const THUMB_TIPS = {
  tech: { palette: ['#0B1F3A', '#00C2FF', '#FFFFFF'], tips: ['Dark navy background with one bright cyan accent reads as "tech" at small sizes.', 'Put the product or screen on the right third and 3–4 words of white text on the left.'] },
  gaming: { palette: ['#1A0033', '#FF2E88', '#39FF14'], tips: ['High-saturation neon on a near-black background stands out in a busy feed.', 'Use a big facial reaction or in-game moment; keep text to 2–3 words.'] },
  fitness: { palette: ['#111111', '#FF5A1F', '#F5F5F5'], tips: ['Warm orange or red on black suggests energy and effort.', 'Before/after splits work best with a thin bright divider line.'] },
  food: { palette: ['#FFF4E0', '#E63946', '#2A9D8F'], tips: ['Warm, light backgrounds make food look fresh; avoid blue tints on the dish.', 'Shoot close and slightly above; fill at least half the frame with the food.'] },
  travel: { palette: ['#0077B6', '#FFD166', '#FFFFFF'], tips: ['Blue sky or sea plus a warm yellow text block gives strong contrast.', 'One clear landmark or person beats a wide busy landscape.'] },
  business: { palette: ['#0D1B2A', '#2EC4B6', '#FFD60A'], tips: ['Deep navy with a yellow highlight word signals money and focus.', 'Show one number (for example "$1,200/mo") large; keep the rest small.'] },
  education: { palette: ['#FFFFFF', '#3A86FF', '#FFBE0B'], tips: ['Light background with a blue accent feels clear and trustworthy.', 'A simple diagram or arrow pointing at the key idea helps viewers know what they will learn.'] },
  beauty: { palette: ['#FFE5EC', '#C9184A', '#FFFFFF'], tips: ['Soft pink backgrounds with one rich accent colour keep skin tones natural.', 'Close-up face with even lighting; avoid heavy filters that shift skin colour.'] },
  music: { palette: ['#000000', '#FFB703', '#8338EC'], tips: ['Black background with a gold or purple glow suits music content.', 'Instrument or artist large in frame; song or topic in 1–3 words.'] },
  default: { palette: ['#111827', '#F43F5E', '#FFFFFF'], tips: ['One dark background, one bright accent, white text: the simplest high-contrast combo.', 'Limit text to about 4 words and test that it reads at phone size.'] },
};

export const GENERAL_THUMB_TIPS = [
  'Check your thumbnail at 160×90 px — that is roughly how it looks in search on a phone.',
  'Avoid putting text in the bottom-right corner; YouTube covers it with the video length.',
  'Use contrast between subject and background (light on dark or dark on light), not similar tones.',
  'Keep the title and thumbnail text different so they add information instead of repeating.',
];

export function thumbnailTips(nicheName) {
  const t = THUMB_TIPS[nicheName] || THUMB_TIPS.default;
  return { niche: THUMB_TIPS[nicheName] ? nicheName : 'default', palette: t.palette, tips: [...t.tips, ...GENERAL_THUMB_TIPS] };
}

/** RFC 4180-style CSV field. Also neutralises spreadsheet formula injection. */
export function csvField(value) {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buildCsv(topic, titles, hashtags) {
  const rows = [['type', 'text', 'characters', 'fits_60_char_search', 'topic']];
  for (const t of titles) rows.push(['title', t.title, t.length, t.fitsSearch ? 'yes' : 'no', topic]);
  for (const h of hashtags) rows.push(['hashtag', `#${h.tag}`, [...`#${h.tag}`].length, '', topic]);
  return rows.map((r) => r.map(csvField).join(',')).join('\r\n') + '\r\n';
}
