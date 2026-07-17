/* themes.mjs — the design system layer.
 *
 * A deck's look is NOT the builder's opinion. Some people want a dark editorial
 * deck; some people want something that looks like a school presentation. Both
 * are correct. So the arc is hard-coded and the design is entirely yours.
 *
 * Use a preset:            "theme": "boardroom"
 * Tweak a preset:          "theme": { "preset": "boardroom", "accent": "#e11d48" }
 * Bring your own system:   "theme": { "bg": "#fff", "headingFont": "Arial Black", ... }
 *
 * FONT RULE: a name with no comma ("Playfair Display") is fetched from Google Fonts.
 * A stack with commas ("Arial, Helvetica, sans-serif") is treated as system fonts and
 * nothing is downloaded. So if you want your deck to look like Arial on a projector,
 * write "Arial, sans-serif" and it will.
 */

export const THEMES = {
  // dark editorial. the breakloop look.
  champagne: {
    label: 'champagne — dark editorial, serif headlines, gold accent',
    bg: '#08080a', ink: '#f2f0ec', ink2: '#9b968d', ink3: '#5f5a52',
    accent: '#c9a227', hair: 'rgba(242,240,236,.09)',
    headingFont: 'Playfair Display', headingWeight: 400, headingCase: 'none', headingTrack: '-.02em',
    bodyFont: 'Inter', bodyWeight: 300, numFont: 'JetBrains Mono',
    accentStyle: 'italic', vignette: true, rule: false,
  },

  // what most people mean by "a normal presentation". light, clean, unfussy.
  boardroom: {
    label: 'boardroom — light, clean sans, looks like a normal business deck',
    bg: '#ffffff', ink: '#111418', ink2: '#4a5058', ink3: '#8b929b',
    accent: '#2563eb', hair: 'rgba(17,20,24,.12)',
    headingFont: 'Inter', headingWeight: 600, headingCase: 'none', headingTrack: '-.02em',
    bodyFont: 'Inter', bodyWeight: 400, numFont: 'Inter',
    accentStyle: 'bold', vignette: false, rule: true,
  },

  // the school-presentation look, unironically. system fonts, nothing downloaded.
  classroom: {
    label: 'classroom — system fonts, high contrast, zero styling. a school deck.',
    bg: '#ffffff', ink: '#000000', ink2: '#333333', ink3: '#666666',
    accent: '#0b5cad', hair: 'rgba(0,0,0,.2)',
    headingFont: 'Arial, Helvetica, sans-serif', headingWeight: 700, headingCase: 'none', headingTrack: '0',
    bodyFont: 'Arial, Helvetica, sans-serif', bodyWeight: 400, numFont: 'Arial, Helvetica, sans-serif',
    accentStyle: 'underline', vignette: false, rule: true,
  },

  // modern dark saas.
  midnight: {
    label: 'midnight — dark, heavy sans, electric accent',
    bg: '#0b0f19', ink: '#f4f6fb', ink2: '#98a2b8', ink3: '#5b6478',
    accent: '#5b9cff', hair: 'rgba(244,246,251,.10)',
    headingFont: 'Inter', headingWeight: 700, headingCase: 'none', headingTrack: '-.035em',
    bodyFont: 'Inter', bodyWeight: 400, numFont: 'JetBrains Mono',
    accentStyle: 'bold', vignette: true, rule: false,
  },

  // print/editorial. cream, serif, red.
  press: {
    label: 'press — cream, editorial serif, red accent',
    bg: '#f7f4ed', ink: '#14110d', ink2: '#57503f', ink3: '#8d8574',
    accent: '#b3311f', hair: 'rgba(20,17,13,.14)',
    headingFont: 'Fraunces', headingWeight: 400, headingCase: 'none', headingTrack: '-.015em',
    bodyFont: 'Inter', bodyWeight: 400, numFont: 'JetBrains Mono',
    accentStyle: 'italic', vignette: false, rule: true,
  },

  // brutalist. black, white, mono, no color at all.
  mono: {
    label: 'mono — black on white, monospace, no color',
    bg: '#fafafa', ink: '#0a0a0a', ink2: '#3d3d3d', ink3: '#7a7a7a',
    accent: '#0a0a0a', hair: 'rgba(10,10,10,.18)',
    headingFont: 'JetBrains Mono', headingWeight: 500, headingCase: 'none', headingTrack: '-.04em',
    bodyFont: 'JetBrains Mono', bodyWeight: 400, numFont: 'JetBrains Mono',
    accentStyle: 'highlight', vignette: false, rule: true,
  },
};

export const DEFAULT_THEME = 'champagne';

/** Merge a user's `theme` (string | object | undefined) over a preset. */
export function resolveTheme(theme, legacyAccent) {
  let base, custom = {};
  if (typeof theme === 'string') {
    base = THEMES[theme];
    if (!base) throw new Error(`unknown theme "${theme}". available: ${Object.keys(THEMES).join(', ')}`);
  } else if (theme && typeof theme === 'object') {
    const presetName = theme.preset || DEFAULT_THEME;
    base = THEMES[presetName];
    if (!base) throw new Error(`unknown preset "${presetName}". available: ${Object.keys(THEMES).join(', ')}`);
    custom = { ...theme };
    delete custom.preset;
  } else {
    base = THEMES[DEFAULT_THEME];
  }
  const t = { ...base, ...custom };
  // back-compat: accent_color used to be a top-level spec field
  if (legacyAccent && !custom.accent && typeof theme !== 'object') t.accent = legacyAccent;
  return t;
}

/** Build the Google Fonts <link>, or '' if every font is a system stack. */
export function fontLink(t) {
  const wanted = new Map(); // family -> Set of axis specs
  const add = (font, weight, italic) => {
    if (!font || font.includes(',')) return; // system stack — download nothing
    const fam = font.trim();
    if (!wanted.has(fam)) wanted.set(fam, new Set());
    wanted.get(fam).add(`${italic ? 1 : 0},${weight}`);
  };
  add(t.headingFont, t.headingWeight, false);
  if (t.accentStyle === 'italic') add(t.headingFont, t.headingWeight, true);
  add(t.bodyFont, t.bodyWeight, false);
  add(t.bodyFont, 500, false); // presenter-note bold
  add(t.numFont, 500, false);

  if (!wanted.size) return '';
  const parts = [...wanted.entries()].map(([fam, axes]) => {
    const specs = [...axes].sort();
    const hasItalic = specs.some(s => s.startsWith('1,'));
    const family = fam.replace(/ /g, '+');
    return hasItalic
      ? `family=${family}:ital,wght@${specs.join(';')}`
      : `family=${family}:wght@${specs.map(s => s.split(',')[1]).join(';')}`;
  });
  return `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?${parts.join('&')}&display=swap" rel="stylesheet">`;
}

/** Quote a font for CSS: "Playfair Display" -> "'Playfair Display', serif"; stacks pass through. */
export function cssFont(font, fallback) {
  if (!font) return fallback;
  return font.includes(',') ? font : `'${font}', ${fallback}`;
}

/** How the accent phrase inside a headline is treated. */
export function accentCss(t) {
  switch (t.accentStyle) {
    case 'bold': return 'font-style:normal;font-weight:800;color:var(--accent)';
    case 'underline': return 'font-style:normal;color:inherit;text-decoration:underline;text-decoration-color:var(--accent);text-decoration-thickness:.11em;text-underline-offset:.14em';
    case 'highlight': return 'font-style:normal;color:var(--bg);background:var(--accent);padding:0 .18em';
    case 'plain': return 'font-style:normal;color:inherit';
    case 'italic':
    default: return 'font-style:italic;color:var(--accent)';
  }
}
