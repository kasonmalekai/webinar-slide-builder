#!/usr/bin/env node
/* webinar-slide-builder — one module out of breakloopOS, free.
 *
 * spec.json  →  claude (your auth)  →  deck.html
 *
 * It doesn't fill in a template. It writes the deck against a proven 18-beat webinar
 * arc, then renders it in YOUR design system. No dependencies. No account. No key.
 *
 *   node build.mjs --init            walk through the spec, no docs needed
 *   node build.mjs                   build from spec.json
 *   node build.mjs spec.json -o deck.html
 *   node build.mjs --themes          list the design presets
 *
 * Requires the Claude Code CLI on your PATH (`claude`). If you can't run this,
 * that's useful information about where you are.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { THEMES, DEFAULT_THEME, resolveTheme, fontLink, cssFont, accentCss } from './themes.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const has = f => argv.includes(f);
const flagVal = f => { const i = argv.indexOf(f); return i > -1 ? argv[i + 1] : null; };

// ── --themes ────────────────────────────────────────────────────────
if (has('--themes')) {
  console.log('\n  design presets — set "theme" in spec.json\n');
  for (const [k, t] of Object.entries(THEMES)) {
    console.log(`  ${k.padEnd(11)} ${t.label}${k === DEFAULT_THEME ? '   (default)' : ''}`);
  }
  console.log(`
  tweak one:      "theme": { "preset": "boardroom", "accent": "#e11d48" }
  bring your own: "theme": { "bg": "#fff", "ink": "#111", "accent": "#e11d48",
                             "headingFont": "Arial, sans-serif", "bodyFont": "Arial, sans-serif",
                             "accentStyle": "underline", "vignette": false }

  fonts: a bare name ("Playfair Display") loads from Google Fonts.
         a stack with commas ("Arial, sans-serif") uses system fonts, downloads nothing.
  accentStyle: italic | bold | underline | highlight | plain
`);
  process.exit(0);
}

// ── --init ──────────────────────────────────────────────────────────
async function init() {
  if (!process.stdin.isTTY) {
    console.error(`
  --init is interactive and needs a terminal (stdin isn't one here).

  run it directly in your terminal:
      node build.mjs --init

  or skip the wizard and edit the example by hand:
      cp spec.example.json spec.json
`);
    process.exit(1);
  }

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  // ctrl-D / closed stdin must end this cleanly, not hang on an unsettled promise
  const ac = new AbortController();
  rl.on('close', () => ac.abort());
  const ask = async (q, d) => {
    const a = (await rl.question(`  ${q}${d ? ` (${d})` : ''}\n  > `, { signal: ac.signal })).trim();
    console.log('');
    return a || d || '';
  };

  console.log(`
  ── webinar slide builder ────────────────────────────────
  answer these and it writes spec.json for you. the more
  specific you are, the less generic your deck. enter to skip
  the optional ones.
`);
  const spec = {};
  spec.offer = await ask('what do you sell, to whom?');
  spec.audience = await ask('who is in the room? be specific — their situation, not their job title.');
  spec.promise = await ask('the ONE outcome you promise. one.');
  const mech = await ask('your name for your mechanism? (blank = it names one for you)');
  if (mech) spec.mechanism = mech;

  console.log('  proof points — your REAL numbers, one per line, blank line to finish.');
  console.log('  it will NOT invent these. skip them and you get [YOUR NUMBER HERE] blanks.\n');
  spec.proof = [];
  for (;;) { const p = (await rl.question('  > ', { signal: ac.signal })).trim(); if (!p) break; spec.proof.push(p); }
  if (!spec.proof.length) delete spec.proof;
  console.log('');

  const nf = await ask('who is this NOT for? (one of the highest-converting slides — worth answering)');
  if (nf) spec.not_for = nf;
  const notes = await ask('anything else that shapes it? objections, competitors, what they already tried.');
  if (notes) spec.notes = notes;

  console.log('  design system:');
  Object.entries(THEMES).forEach(([k, t], i) => console.log(`    ${i + 1}. ${k.padEnd(11)} ${t.label}`));
  const pick = await ask('\n  pick a number', '1');
  spec.theme = Object.keys(THEMES)[(parseInt(pick, 10) || 1) - 1] || DEFAULT_THEME;

  rl.close();
  const out = path.join(process.cwd(), 'spec.json');
  if (fs.existsSync(out)) {
    const bak = out + '.bak';
    fs.copyFileSync(out, bak);
    console.log(`  (existing spec.json backed up to ${path.basename(bak)})`);
  }
  fs.writeFileSync(out, JSON.stringify(spec, null, 2));
  console.log(`\n  ✓ wrote ${out}\n\n  now run:  node build.mjs\n`);
}

if (has('--init')) {
  try { await init(); }
  catch (e) {
    if (e?.name === 'AbortError') { console.log('\n\n  cancelled. nothing written.\n'); process.exit(0); }
    console.error(`\n  ✗ ${e.message}\n`); process.exit(1);
  }
  process.exit(0);
}

// ── load spec ───────────────────────────────────────────────────────
const specPath = argv.find(a => !a.startsWith('-') && argv[argv.indexOf(a) - 1] !== '-o') || 'spec.json';
const OUT = flagVal('-o') || 'deck.html';

if (!fs.existsSync(specPath)) {
  console.error(`
  no spec found at "${specPath}"

  run this and it'll walk you through it:
      node build.mjs --init

  or copy the example and edit it:
      cp ${path.relative(process.cwd(), path.join(HERE, 'spec.example.json'))} spec.json
`);
  process.exit(1);
}

let spec;
try { spec = JSON.parse(fs.readFileSync(specPath, 'utf8')); }
catch (e) { console.error(`\n  spec.json isn't valid JSON — ${e.message}\n  (a trailing comma or a smart quote will do this.)\n`); process.exit(1); }

for (const k of ['offer', 'audience', 'promise']) {
  if (!spec[k]) { console.error(`\n  spec is missing "${k}". run: node build.mjs --init\n`); process.exit(1); }
}

let theme;
try { theme = resolveTheme(spec.theme, spec.accent_color); }
catch (e) { console.error(`\n  ${e.message}\n  see them with: node build.mjs --themes\n`); process.exit(1); }

// ── the arc. this is the part that matters. ──────────────────────────
// A webinar isn't slides, it's a sequence that moves one belief at a time.
// Skip a beat and the close has nothing to stand on.
const ARC = `
1.  hero            — the hook + who it's for. one promise, no throat-clearing.
2.  origin          — why YOU. the specific scar that made you see this.
3.  problem         — name their actual pain in their words, not the polite version.
4.  agitate         — what it costs them to leave it alone. concrete, not doom.
5.  proof           — receipts. the thing that makes the rest believable.
6.  social-proof    — other people, real numbers.
7.  mechanism-intro — name the thing. it must have a NAME or it's just advice.
8.  mechanism-steps — the mechanism broken into its parts. one idea per slide.
9.  framework       — the rules/laws that govern it.
10. results         — what it produced. specifics.
11. honest-loser    — the one that didn't work, and why. THIS is what buys trust.
12. pattern         — what all the wins have in common.
13. program         — what they actually get. system + support.
14. edge            — the real reason this works when other things didn't.
15. decision        — A vs B. two futures, drawn plainly.
16. from-me         — personal. drop the pitch voice entirely here.
17. qualification   — who this is for, and who it is NOT for. saying no sells.
18. close           — the ask. soft. book a call. no price on a webinar.
`.trim();

const RULES = `
- ONE idea per slide. If a slide has two ideas it has zero.
- Headlines are short and declarative. The body carries the nuance.
- Every claim in the deck must be something the presenter can actually defend out loud.
- NEVER INVENT A NUMBER. Any figure that functions as evidence — a result, metric, count,
  timeframe, case study — must come from PROOF POINTS above, or be written as
  [YOUR NUMBER HERE] for the presenter to fill in. Restating a number already given in
  THE AUDIENCE or THE OFFER is fine (that is their own copy, not a new claim).
- This includes ILLUSTRATIVE numbers. Do not write "you can't predict revenue within $10k"
  or "most agencies waste 20 hours a week" to sound concrete. If you have no real figure,
  make the point qualitatively. An invented number the presenter cannot defend is the one
  thing that loses the room.
- The honest-loser slide is mandatory and must be genuinely unflattering. A deck with
  no losses reads as a deck that's lying about the wins.
- No hype adjectives. No "revolutionary", "game-changing", "secret". Plain and specific
  beats loud every time.
- Close soft. A webinar close asks for a conversation, never a card.
`.trim();

const prompt = `You are writing a webinar deck. Output ONLY JSON, no prose, no code fence.

THE OFFER:      ${spec.offer}
THE AUDIENCE:   ${spec.audience}
THE PROMISE:    ${spec.promise}
${spec.mechanism ? `THE MECHANISM (name it exactly this): ${spec.mechanism}` : 'THE MECHANISM: invent a NAME for their mechanism. Name the outcome or the process, never something cute.'}
${spec.proof?.length ? `PROOF POINTS (use these, do not invent others):\n${spec.proof.map(p => `- ${p}`).join('\n')}` : 'PROOF: none supplied — use [YOUR NUMBER HERE] placeholders so the presenter fills them in.'}
${spec.not_for ? `NOT FOR: ${spec.not_for}` : ''}
${spec.notes ? `EXTRA CONTEXT: ${spec.notes}` : ''}

THE ARC (follow it in order, one section per beat):
${ARC}

RULES:
${RULES}

Return exactly this shape:
{
  "title": "the deck title",
  "sections": [
    {
      "beat": "hero|origin|problem|agitate|proof|social-proof|mechanism-intro|mechanism-steps|framework|results|honest-loser|pattern|program|edge|decision|from-me|qualification|close",
      "eyebrow": "tiny uppercase label, 1-4 words",
      "headline": "the slide headline, short and declarative",
      "accent": "the 2-5 word phrase inside the headline to emphasise. MUST appear verbatim inside headline, or empty string",
      "body": "1-3 sentences. plain. can be empty for big-statement slides.",
      "bullets": ["optional. 2-5 items max. omit if not needed."],
      "stats": [{"value":"$8k → $151k","label":"per month"}],
      "note": "optional presenter note — what to SAY here that isn't on the slide"
    }
  ]
}
Use "stats" only where a number genuinely lands. Use "bullets" sparingly. Most slides need neither.
For mechanism-steps emit one section PER step (3-5 steps).`;

// ── run claude ──────────────────────────────────────────────────────
function claude(p) {
  return new Promise((resolve, reject) => {
    const bin = process.env.CLAUDE_BIN || 'claude';
    const proc = spawn(bin, ['-p', '--model', 'sonnet', '--output-format', 'text'], { stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '', err = '';
    proc.on('error', () => reject(new Error(
      `couldn't run "${bin}".\n  install the Claude Code CLI (https://claude.com/claude-code), or point at it:\n      CLAUDE_BIN=/full/path/to/claude node build.mjs`)));
    proc.stdout.on('data', d => out += d);
    proc.stderr.on('data', d => err += d);
    proc.on('close', c => c !== 0 ? reject(new Error(err.slice(0, 300) || `claude exited ${c}`)) : resolve(out.trim()));
    proc.stdin.write(p); proc.stdin.end();
  });
}
const parseLoose = (raw) => {
  const c = raw.replace(/^```(?:json)?\s*/m, '').replace(/```\s*$/m, '').trim();
  const s = c.indexOf('{'), e = c.lastIndexOf('}');
  if (s < 0) throw new Error('claude returned no JSON:\n' + raw.slice(0, 400));
  return JSON.parse(c.slice(s, e + 1));
};

// ── render ──────────────────────────────────────────────────────────
const esc = s => String(s ?? '').replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
const accentize = (headline, accent) => {
  const h = esc(headline);
  if (!accent) return h;
  const a = esc(accent);
  return h.includes(a) ? h.replace(a, `<em>${a}</em>`) : h;
};

function render(deck, t) {
  const slides = (deck.sections || []).map((s, i) => `
  <section class="s ${esc(s.beat)}" data-beat="${esc(s.beat)}">
    <div class="inner fadeup">
      ${s.eyebrow ? `<div class="eyebrow"><span class="tick"></span>${esc(s.eyebrow)}</div>` : ''}
      <h2>${accentize(s.headline, s.accent)}</h2>
      ${s.body ? `<p>${esc(s.body)}</p>` : ''}
      ${s.stats?.length ? `<div class="stats">${s.stats.map(x => `<div class="stat"><div class="v">${esc(x.value)}</div><div class="l">${esc(x.label)}</div></div>`).join('')}</div>` : ''}
      ${s.bullets?.length ? `<ul>${s.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
      ${s.note ? `<div class="note"><b>say:</b> ${esc(s.note)}</div>` : ''}
    </div>
    <div class="idx">${String(i + 1).padStart(2, '0')}</div>
  </section>`).join('\n');

  const vignette = t.vignette
    ? `background-image:radial-gradient(120% 70% at 50% 0%, color-mix(in srgb, var(--accent) 7%, transparent) 0%, transparent 60%)`
    : '';
  const loserVignette = t.vignette
    ? `.s.honest-loser{background-image:radial-gradient(120% 70% at 50% 0%, rgba(190,80,70,.10) 0%, transparent 60%)}`
    : `.s.honest-loser .eyebrow{color:#b3311f}.s.honest-loser .eyebrow .tick{background:#b3311f}`;

  return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(deck.title || spec.offer)}</title>
${fontLink(t)}
<style>
 :root{--bg:${t.bg};--ink:${t.ink};--ink2:${t.ink2};--ink3:${t.ink3};--accent:${t.accent};--hair:${t.hair}}
 *{margin:0;padding:0;box-sizing:border-box}
 body{background:var(--bg);color:var(--ink);font-family:${cssFont(t.bodyFont, 'system-ui, sans-serif')};font-weight:${t.bodyWeight};line-height:1.7;-webkit-font-smoothing:antialiased}
 .bar{position:fixed;top:0;left:0;height:2px;background:var(--accent);width:0;z-index:99;transition:width .1s}
 .s{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:8vh 7vw;position:relative;${t.rule ? 'border-bottom:1px solid var(--hair);' : ''}${vignette}}
 ${loserVignette}
 .inner{max-width:900px;width:100%}
 .eyebrow{font-size:11px;letter-spacing:.32em;text-transform:uppercase;color:var(--accent);display:flex;align-items:center;gap:12px;margin-bottom:24px;font-weight:500}
 .eyebrow .tick{width:28px;height:1px;background:var(--accent)}
 h2{font-family:${cssFont(t.headingFont, 'Georgia, serif')};font-weight:${t.headingWeight};font-size:clamp(2rem,5.5vw,4rem);line-height:1.06;letter-spacing:${t.headingTrack};max-width:20ch;${t.headingCase && t.headingCase !== 'none' ? `text-transform:${t.headingCase};` : ''}}
 h2 em{${accentCss(t)}}
 p{color:var(--ink2);font-size:clamp(1rem,1.6vw,1.2rem);margin-top:22px;max-width:56ch}
 ul{margin:26px 0 0 1.1rem;color:var(--ink2);max-width:56ch}
 li{margin-bottom:12px}
 .stats{display:flex;gap:48px;margin-top:36px;flex-wrap:wrap}
 .v{font-family:${cssFont(t.numFont, 'ui-monospace, monospace')};font-size:clamp(1.5rem,3.4vw,2.4rem);color:var(--accent);font-weight:500}
 .l{font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:var(--ink3);margin-top:8px}
 .note{margin-top:34px;padding:14px 18px;border-left:2px solid var(--hair);color:var(--ink3);font-size:.86rem;max-width:56ch}
 .note b{color:var(--ink2);font-weight:500}
 .idx{position:absolute;bottom:4vh;right:5vw;font-family:${cssFont(t.numFont, 'ui-monospace, monospace')};font-size:11px;color:var(--ink3)}
 .fadeup{opacity:0;transform:translateY(22px);transition:opacity .7s ease,transform .7s ease}
 .fadeup.in{opacity:1;transform:none}
 @media print{.s{min-height:auto;page-break-after:always;border:none}.fadeup{opacity:1;transform:none}.bar{display:none}}
 @media (max-width:600px){.s{padding:6vh 7vw}.stats{gap:28px}}
</style></head><body>
<div class="bar" id="bar"></div>
${slides}
<script>
 // if anything here throws, the deck must still be readable — so reveal first, animate second.
 try{
   var io=new IntersectionObserver(function(es){es.forEach(function(e){e.isIntersecting&&e.target.classList.add('in')})},{threshold:.15});
   document.querySelectorAll('.fadeup').forEach(function(e){io.observe(e)});
   addEventListener('scroll',function(){var h=document.body.scrollHeight-innerHeight;document.getElementById('bar').style.width=(scrollY/h*100)+'%'});
 }catch(err){ document.querySelectorAll('.fadeup').forEach(function(e){e.classList.add('in')}); }
</script></body></html>`;
}

// ── go ──────────────────────────────────────────────────────────────
(async () => {
  console.log(`\n  building a deck for: ${spec.offer}`);
  console.log(`  audience: ${spec.audience}`);
  console.log(`  design:   ${typeof spec.theme === 'string' ? spec.theme : (spec.theme?.preset || DEFAULT_THEME)}${typeof spec.theme === 'object' ? ' (customised)' : ''}`);
  console.log(`\n  writing against the 18-beat arc…`);
  const raw = await claude(prompt);
  const deck = parseLoose(raw);
  const n = (deck.sections || []).length;
  if (!n) throw new Error('claude returned no sections');
  fs.writeFileSync(OUT, render(deck, theme));
  console.log(`\n  ✓ ${n} slides → ${path.resolve(OUT)}`);
  console.log(`\n  open it in a browser. cmd+P to export a pdf.`);
  console.log(`  every slide has a presenter note under it. read those before you present.`);
  console.log(`  don't like the look? node build.mjs --themes`);
  console.log(`\n  ────────────────────────────────────────────────────────`);
  console.log(`  you now have a deck in about a minute.`);
  console.log(`  you still don't know if a webinar is the right front door`);
  console.log(`  for this offer, or if the offer should exist at all.`);
  console.log(`  that part isn't the machine. that's the operator.`);
  console.log(`  ────────────────────────────────────────────────────────\n`);
})().catch(e => { console.error(`\n  ✗ ${e.message}\n`); process.exit(1); });
