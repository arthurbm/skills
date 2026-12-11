# The Kit

Ready pieces for slide shapes that recur from one Presentation to the next: an agenda, a comparison, a sequence in time, a demo's saved output, a closing slide, a link to take away, a question held back for a guess, code read a few lines at a time, items taking turns in one place. Each lives in this skill's [`kit/`](kit/) folder and enters a Presentation only when one of its slides has that shape, so a Presentation holds only the pieces it uses.

The Kit is an offer, and any slide may ignore it. When a slide's content already has a piece's shape, the piece saves rebuilding it and has already been measured under three themes. When the content has a shape of its own, write the slide by hand: bending an argument to fit a piece costs more than the piece saves. A Presentation that uses no piece at all is a normal Presentation.

## Taking a piece

1. **Copy its file to the same path in the Presentation.** `kit/` is laid out like a Presentation, so a component goes to `components/` and a layout to `layouts/`: `cp <this skill's folder>/kit/components/Compare.vue components/`. Slidev picks it up by its file name; nothing is imported or registered.
2. **Add the package it needs, if any.** A piece that imports a package names it on a `Needs:` line in its header comment (`Needs: uqr@^0.1.3`). Add it with the workspace's package manager, `pnpm add uqr@^0.1.3`: under pnpm's strict layout a package Slidev itself uses is still out of reach until the Presentation lists it, and the build fails on the import.
3. **Use it on the slide**, as its header shows. The header also lists the optional CSS variables that adjust it.
4. **Measure.** A piece passes the same gate as any slide ([MEASUREMENT.md](MEASUREMENT.md)); it measured clean in the skill's sample, not in this Presentation.

Once copied, the file is the Presentation's own: adapt it to the slide, and delete it when no slide uses it any more. Every piece follows the theme-agnostic contract in [STRUCTURE.md](STRUCTURE.md#working-in-any-theme), so it works in a Presentation that keeps another theme. Its colours come from the text around it and Slidev's primary colour; in a Presentation made from the template, where the Preset's tokens exist, connect a piece's variables to them in `styles/index.css` when its default is not what the Visual direction wants (`--compare-rule: var(--color-rule);`).

## Content pieces

### `Outline`

**File**: `kit/components/Outline.vue`. **Shape**: the agenda, the sections of the Presentation in order, as main text, with the section the slide is in marked.

**Why**: an agenda tells the audience the route before they walk it, and repeating it with the current section marked tells them where they are; organising cues of this kind help people keep the structure of what they hear. _meta-analysis, indirect_

`<Outline />` on a slide early in the first section, under a title that states the route. It reads the sections from the slides' own `section:`, so it never goes stale. The template's section opener already carries a trail of every section with its own marked, so in a Presentation made from the template the Outline is the one full agenda near the start; in a Presentation whose section openers come from another theme, put it on each opener too, where it marks that section. `:mark="false"` marks none.

### `Compare`

**File**: `kit/components/Compare.vue`. **Shape**: two or more options measured on the same criteria, with the one the slide argues for set apart.

**Why**: a comparison is a table. Cards side by side frame each option as a box of equal weight and hide that they are measured on the same rows; a table lines the values up so the eye reads across a criterion and down an option ([HOUSE-RULES.md](HOUSE-RULES.md#slides)). _review + expert, indirect_

```html
<Compare
  :options="['List', 'Hash table']"
  :rows="[
    ['Finding one name in a million', 'up to a million', 'about 2'],
    ['Names kept in order', 'yes', 'no'],
  ]"
  mark="Hash table"
/>
```

Each row is its criterion, then one value per option. `mark` sets one option apart by weight and a bar in the primary colour, never by colour alone. A plain Markdown table serves when no option is argued for.

### `Timeline`

**File**: `kit/components/Timeline.vue`. **Shape**: dated events in order, where the order and the gaps between them are the point (a history, a release sequence, the stages of an incident).

**Why**: a line with a mark per event shows sequence at a glance, where a bulleted list of dates must be read item by item. _expert_

`<Timeline :events="[{ when: '1953', what: 'Luhn chains the keys that share a slot' }, …]" />`. Events take equal shares of the width, so keep to six or fewer and to a short line each; the gaps are not drawn to scale, so a slide whose point is the length of a gap needs a figure drawn to scale instead. Steps with no dates are a numbered list or a diagram.

### `Terminal`

**File**: `kit/components/Terminal.vue`. **Shape**: a command and the output it gave, saved: the backup slide right after a live demo, or the demo itself when it cannot run in the room.

**Why**: live demos fail on the day (no network, a different machine, a slow build), and a presenter with the output saved carries on instead of apologising; the saved output also lets the audience read what scrolled past. _practice_

```html
<Terminal
  command="python3 lookup.py"
  :output="[
    '    names        list',
    '    1,000     12.0 µs',
  ]"
  recorded="Saved from a run with Python 3.12, December 2026"
/>
```

Paste the real output, one string per line in single quotes, so Markdown cannot strip the leading spaces that align its columns; cut lines from the middle rather than invent any. `recorded` says under the screen when and where it was saved, so the audience knows it is a recording. Colours and font follow Slidev's code variables, which every theme sets. Output wider than the slide is caught by the measurement: cut columns, or split the output across two slides.

### Takeaways (`layout: takeaways`)

**File**: `kit/layouts/takeaways.vue`. **Shape**: the closing slide, the two to four points the audience should keep, left on screen while the questions run.

**Why**: the last slide stays up longer than any other, through the questions, so it earns the Presentation's summary rather than a "Thank you" or "Questions?" that says nothing for those minutes. _expert_

```md
---
layout: takeaways
---

# A title that states the whole Presentation's point

1. The first thing to keep, as a sentence that stands alone.
2. The second.

::link::

<QrLink url="https://example.com/slides" />
```

The points are set larger than body text so they read from the back for as long as the slide is up, and every point is on screen when the slide arrives: anyone may look at it at any time, so nothing waits for a click. What follows `::link::` goes beside the points: where to find the slides, the sources, or the presenter.

### `QrLink`

**File**: `kit/components/QrLink.vue`. **Needs**: `uqr`. **Shape**: an address the audience should take away (the slides, a repository, a form), as a QR code with the address written under it.

**Why**: a phone reads a code faster than anyone types an address, and the written address serves whoever cannot scan: a viewer on a call, a reader of the PDF, a seat too far back. _practice_

`<QrLink url="https://example.com/slides" />`. The code is computed while the slides render, by `uqr`, and drawn as one SVG path: nothing is fetched on the day, and it stays sharp at any size. It is the one piece that does not take its colours from the theme: a QR code is read as dark modules on a light ground with a quiet margin, and many readers fail on an inverted code, so it draws its own white tile under black modules, on a dark slide too. A phone reads a code from roughly ten times its width on the screen, so `:size` (200 px on the canvas by default) grows with the room. _expert, indirect_ Point it at an address that will still work in a year. The first time the dev server shows the slide after an install, the page reloads a few times while Vite prepares `uqr`; open the slide once before presenting from the dev server.

### `Predict`

**File**: `kit/components/Predict.vue`. **Shape**: a closed question the audience answers in their heads before the slide does: what a demo will print, which line runs next, what a change costs.

**Why**: an audience that commits to a guess before a demonstration learns more from it than one that only watches, and a wrong guess is remembered with its correction. _experiment_

```html
<Predict
  question="And a hash table of a million names, against one of a thousand?"
  answer="No longer: 0.06 µs a lookup at a thousand, 0.05 µs at a million."
/>
```

The question is on screen when the slide arrives; the answer takes one click, counted in the slide's order like a `v-click` (`at` moves it, as on `v-click`). Until then the answer is hidden from sight and from screen readers, and its room is kept, so nothing moves when it appears. A slide is a prediction only while its answer stays hidden: title the slide with what the audience needs to guess (the setup, or the question itself), and keep the answer out of the title and of anything shown before the click. Leave a few seconds of silence before the click, and say so in the notes. Two or three predictions fit a Presentation; one on every slide turns the talk into a quiz. Before a live demo, put the prediction on the slide before it.

### `CodeWalk`

**File**: `kit/components/CodeWalk.vue`. **Shape**: code read a few lines at a time, with what the lines in focus do written beside them.

**Why**: highlighting the lines being spoken about tells the eye where to look in a block it cannot read all at once, and the explanation beside them carries the point for whoever missed the sentence, a viewer on a call, or a reader of the PDF. _meta-analysis, indirect_

````md
<CodeWalk :steps="[
  'Takes the table and the key to look for.',
  'Starts at the slot the key hashes to.',
]">

```py {1|2}
def find(table, key):
    i = slot(key, len(table))
```

</CodeWalk>
````

The highlighting is Slidev's own: the ranges in the code block's braces, one per click. Give one explanation per range, in the same order, and leave a blank line after the opening tag and before the closing one so the block is read as Markdown. The walk counts the clicks the block takes inside it, so the explanation follows the highlight forward, back, and wherever the block falls among the slide's other clicks. Write each explanation as a fact about its lines ("Starts at the slot the key hashes to"), short enough to read in the time the lines are lit; what the presenter says around it goes in the notes ([HOUSE-RULES.md](HOUSE-RULES.md#slides)). The code keeps its full width, and the explanation moves under it when less than `--code-walk-width` (10em) is left beside it. A PDF without clicks shows the last range and its explanation.

### `Swap`

**File**: `kit/components/Swap.vue`. **Shape**: items that take turns in one place, one per click: alternatives explained one at a time, the states of one thing, examples given in turn.

**Why**: one item on screen keeps the room on the one being spoken about, and a place that keeps its size lets the eye read the change as the content changing, where a place that grows and shrinks moves everything below it. _inference_

```html
<Swap :items="[
  'Chaining keeps every key that hashes to a slot in a list hung from that slot.',
  'Linear probing sends the second key on one slot at a time, until it finds a free one.',
]" />
```

The first item shows when the slide arrives and the next comes at each click (`at` moves the first change, as on `v-click`). Every item sits in the same grid cell, so the place is as large as the largest item from the start, and the items off screen are hidden from screen readers too. Slidev's `<v-switch>` also shows one slot per click in one place, but its place takes the height of the slot showing; reach for it when the slots are the same size or carry markup that a string cannot. A PDF without clicks shows only the last item, so put last the one the slide's point rests on. When the audience needs the items side by side to compare them, they are a list or a `Compare`, not a Swap.

## Motion pieces

Pieces that move follow the three rules in [MOTION.md](MOTION.md#three-rules) (forward and back, a still frame that reads alone, reduced motion respected) and add no runtime dependency: CSS, the Web Animations API, and what Slidev bundles.

## What Slidev already provides

The Kit adds nothing Slidev already does. Before reaching for a piece, or writing one, check this list; Slidev's bundled reference (`node_modules/@slidev/cli/skills/slidev/`) has the syntax.

- **Reveals**: `v-click`, `v-after`, `v-clicks` (a list one item per click), `v-click-hide`, and `<v-switch>` (one slot per click range, in one place; `Swap` when the items differ in size).
- **Emphasis**: `v-mark`, a hand-drawn underline, circle or highlight on a click.
- **Code**: line highlighting by click (```` ```py {1|2|3-4} ````), Shiki Magic Move between versions of a snippet, and Monaco with `{monaco-run}` for code run on the slide. `Terminal` is for output saved from elsewhere, not for code run live.
- **Movement**: `v-motion` for an element animated between clicks, and slide transitions.
- **Layouts**: `quote` for a quotation, `fact` for a single number, `two-cols` for a side-by-side, `image-left` and `image-right`.
- **Contents**: `<Toc>` lists the slides' titles; with assertion titles that is every sentence of the Presentation, which is why `Outline` lists sections instead.
- **Others**: `<Arrow>`, `<Transform>`, `<SlideCurrentNo>` and `<SlidesTotal>`. `<AutoFitText>` shrinks text to fit, which moves the overflow below the font floor; split the slide instead.

## Writing a new piece

A piece written for one Presentation can join the Kit once a second Presentation needs the same shape. It follows the contract in [STRUCTURE.md](STRUCTURE.md#working-in-any-theme), and three more things:

- **Class names of its own**, prefixed by the piece (`agenda__item`, `compare__value`). Slidev runs UnoCSS, which turns a class that is also a utility name into a style: a piece with a `class="outline"` draws a black frame around itself.
- **No import from the template or another piece.** It is copied alone; repeat the few lines it needs (the Outline repeats the section-reading lines of the template's `SectionTrail`).
- **A header comment** that says the shape it is for, shows it in use, lists its props and its optional CSS variables, and names any package it imports on a `Needs:` line.
