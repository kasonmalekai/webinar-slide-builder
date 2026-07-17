# webinar-slide-builder

one module out of breakloopOS. yours, free, no strings.

you describe your offer. it writes and renders a full webinar deck against the same 18-beat arc the decks in my machine run on, in your design system. self-contained html. present it from a browser, cmd+P it to a pdf.

this is not a template you fill in. the arc is hard-coded, the writing isn't, and the design is entirely yours.

---

## run it

you need [node](https://nodejs.org) 18+ and the [claude code cli](https://claude.com/claude-code). that's it. no npm install, no api key to buy, no account with me.

```bash
node build.mjs --init     # asks you the questions, writes spec.json
node build.mjs            # builds deck.html
open deck.html            # (windows: start deck.html · linux: xdg-open deck.html)
```

about a minute. you get 20-ish slides with a presenter note under each one.

**not sure it's worth the setup?** open `examples/` first. same offer, two design systems, so you can see what comes out before you type anything.

```bash
node build.mjs --themes              # see the design presets
node build.mjs spec.json -o q3.html  # name the output
CLAUDE_BIN=/path/to/claude node build.mjs   # if claude isn't on your PATH
```

---

## the design system is yours

i like dark serif decks. plenty of people want something that looks like a normal business presentation, or frankly like a school deck. all of those are correct. so the look is a setting, not my opinion.

```bash
node build.mjs --themes
```

| preset | what it looks like |
|---|---|
| `champagne` | dark editorial, serif headlines, gold accent (default) |
| `boardroom` | light, clean sans, a normal business deck |
| `classroom` | system fonts, high contrast, zero styling. a school deck. |
| `midnight` | dark, heavy sans, electric accent |
| `press` | cream, editorial serif, red accent |
| `mono` | black on white, monospace, no color |

tweak one:

```json
"theme": { "preset": "boardroom", "accent": "#e11d48" }
```

or bring your own system entirely:

```json
"theme": {
  "bg": "#ffffff", "ink": "#111111", "ink2": "#444444", "ink3": "#888888",
  "accent": "#e11d48", "hair": "rgba(0,0,0,.12)",
  "headingFont": "Arial Black, sans-serif",
  "bodyFont": "Arial, sans-serif",
  "headingWeight": 900,
  "accentStyle": "underline",
  "vignette": false
}
```

**fonts:** a bare name (`"Playfair Display"`) is fetched from Google Fonts. a stack with commas (`"Arial, sans-serif"`) uses system fonts and downloads nothing. so if you want it to look like Arial on a projector, write `"Arial, sans-serif"` and it will.

**accentStyle:** `italic` · `bold` · `underline` · `highlight` · `plain`. this is how the key phrase inside each headline gets emphasised.

---

## what's in the spec

three things are required. everything else sharpens it.

| field | required | what it does |
|---|---|---|
| `offer` | yes | what you sell, to whom, at what shape |
| `audience` | yes | who's in the room. be specific. "agency owners at $20-80k/mo who are one bad month from panic" beats "business owners" |
| `promise` | yes | the one outcome. one. |
| `mechanism` | no | your name for your thing. leave it out and it names one for you |
| `proof` | no | your real numbers. **it will not invent these.** leave it empty and every proof slide comes back `[YOUR NUMBER HERE]` |
| `not_for` | no | who this isn't for. saying no is one of the highest-converting slides in the deck |
| `notes` | no | objections, competitors, what they've already tried, your voice |
| `theme` | no | a preset name, or your own design system (above) |

vague in, vague out. the spec is where the deck is won.

---

## the arc

this is the actual value here. a webinar isn't slides, it's a sequence that moves one belief at a time. skip a beat and the close has nothing to stand on.

```
 1  hero              the hook + who it's for
 2  origin            why you. the specific scar.
 3  problem           their pain in their words
 4  agitate           what leaving it alone costs
 5  proof             receipts
 6  social-proof      other people, real numbers
 7  mechanism-intro   name the thing
 8  mechanism-steps   one idea per slide, 3-5 of them
 9  framework         the rules that govern it
10  results           what it produced
11  honest-loser      the one that didn't work  <--
12  pattern           what the wins have in common
13  program           what they actually get
14  edge              why this works when other things didn't
15  decision          A vs B. two futures.
16  from-me           personal. pitch voice off.
17  qualification     who it's for and who it isn't
18  close             the ask. soft.
```

**beat 11 is the one everyone skips and it's the one that works.** a deck with no losses in it reads as a deck that's lying about the wins. the builder makes it mandatory. if it comes back flattering, rewrite it yourself and make it hurt.

**beat 18 asks for a conversation, never a card.** no price on a webinar. if you have more than one offer, the webinar sells the call and the call sells the offer.

---

## it will not make up a number about your business

if you don't give it proof, it writes `[YOUR NUMBER HERE]` and leaves the blank for you. it won't invent a case study, and it won't reach for a fake-concrete stat like "most agencies waste 20 hours a week" to sound specific either.

that's not a limitation. an invented number you can't defend when someone asks is the fastest way to lose a room.

other rules it enforces so you don't have to remember them:

- one idea per slide. a slide with two ideas has zero.
- headlines declarative and short. the body carries nuance.
- no hype adjectives. plain and specific beats loud.
- every claim has to be something you can defend out loud.

---

## what this is honestly not

it builds a good deck. it does not know whether a webinar is the right front door for your offer, whether your offer should exist in its current shape, or whether the constraint on your business is anywhere near your slides.

a good slide won't print money for you. that part isn't the machine. that's the operator.

that's not me being coy. it's the actual line: **execution is cheap now. judgment isn't.** this module is proof the execution half is solved. what it can't do for you is the other half.

···

built by [@kasonmalekai](https://instagram.com/kasonmalekai) · part of breakloopOS
