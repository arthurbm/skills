---
layout: section
---

Compute where the key lives instead of searching for it.

<!--
The turn of the talk. 10 seconds.
-->

---

# A hash turns the key into the place where it is stored

```py
def slot(key, size):
    return hash(key) % size
```

<!--
The key computes its own address. 90 seconds.
-->

---

# A hash sends each key straight to its own slot

<svg class="slots" viewBox="0 0 868 300" width="868" height="300" role="img" aria-label="Three keys pass through hash(key) % 8 and land in slots 1, 4 and 6 of an eight-slot table">
  <defs>
    <marker id="slots-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 1 L9 5 L0 9" class="head" /></marker>
    <marker id="slots-head-accent" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 1 L9 5 L0 9" class="head accent" /></marker>
  </defs>
  <text x="0" y="78" class="key">ada</text>
  <text x="0" y="158" class="key accent">grace</text>
  <text x="0" y="238" class="key">alan</text>
  <path class="stroke" d="M64 70 C 180 70, 200 132, 292 140" marker-end="url(#slots-head)" />
  <path class="stroke accent" d="M96 150 L 292 150" marker-end="url(#slots-head-accent)" />
  <path class="stroke" d="M74 230 C 180 230, 200 168, 292 160" marker-end="url(#slots-head)" />
  <rect class="stroke" x="300" y="110" width="200" height="80" rx="6" />
  <text x="400" y="157" class="code" text-anchor="middle">hash(key) % 8</text>
  <path class="stroke accent" d="M508 132 C 590 132, 600 65, 672 65" marker-end="url(#slots-head-accent)" />
  <path class="stroke" d="M508 150 C 590 150, 610 167, 672 167" marker-end="url(#slots-head)" />
  <path class="stroke" d="M508 168 C 590 168, 600 235, 672 235" marker-end="url(#slots-head)" />
  <g class="table">
    <rect class="stroke" x="680" y="14" width="120" height="272" />
    <path class="stroke thin" d="M680 48 H800 M680 82 H800 M680 116 H800 M680 150 H800 M680 184 H800 M680 218 H800 M680 252 H800" />
    <rect class="stroke accent" x="680" y="48" width="120" height="34" />
  </g>
  <text x="740" y="72" class="slot accent" text-anchor="middle">grace</text>
  <text x="740" y="174" class="slot" text-anchor="middle">alan</text>
  <text x="740" y="242" class="slot" text-anchor="middle">ada</text>
  <g class="index">
    <text x="816" y="38">0</text><text x="816" y="72">1</text><text x="816" y="106">2</text><text x="816" y="140">3</text>
    <text x="816" y="174">4</text><text x="816" y="208">5</text><text x="816" y="242">6</text><text x="816" y="276">7</text>
  </g>
</svg>

<style>
/* Each token has a fallback, so the figure keeps its strokes under a theme
   that does not define the template's tokens. */
.slots {
  display: block;
  margin-top: 8px;
  overflow: visible;
}
.slots .stroke {
  fill: none;
  stroke: var(--color-text, currentColor);
  stroke-width: var(--figure-stroke-width, 2px);
  stroke-linecap: round;
  stroke-linejoin: round;
  filter: var(--figure-stroke-filter, none);
}
.slots .stroke.thin {
  stroke: var(--color-text-muted, currentColor);
  stroke-width: calc(var(--figure-stroke-width, 2px) / 2);
}
.slots .stroke.accent {
  stroke: var(--color-accent, var(--slidev-theme-primary));
}
.slots .head {
  fill: none;
  stroke: var(--color-text, currentColor);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.slots .head.accent {
  stroke: var(--color-accent, var(--slidev-theme-primary));
}
.slots text {
  fill: currentColor;
  color: var(--color-text, currentColor);
}
.slots .key {
  font-size: 24px;
}
.slots .code {
  font-family: var(--font-code, monospace);
  font-size: 20px;
}
.slots .slot {
  font-size: 20px;
}
.slots text.accent {
  color: var(--color-accent, currentColor);
  font-weight: 600;
}
.slots .index text {
  font-size: 18px;
  color: var(--color-text-muted, currentColor);
}
</style>

<!--
Follow grace through the box: the key computes its own slot, no search. 60 seconds.
-->

---

# Searching a list of a million names takes a thousand times longer than a list of a thousand

<Predict
  question="And a hash table of a million names, against one of a thousand?"
  answer="No longer: 0.06 µs a lookup at a thousand names, 0.05 µs at a million."
/>

<!--
Ask, and give the room a few seconds to settle on a guess before the click.

[click] Then run the demo, or show the saved run on the next slide.

40 seconds.
-->

---

# Timed on a laptop, the list slows a thousandfold and the hash table not at all

<Terminal
  command="python3 lookup.py"
  :output="[
    '    names        list  hash table',
    '    1,000     12.0 µs     0.06 µs',
    '   10,000    115.2 µs     0.05 µs',
    '  100,000   1299.6 µs     0.06 µs',
    '1,000,000  13132.4 µs     0.05 µs',
  ]"
  recorded="Saved from a run with Python 3.12, December 2026"
/>

<!--
The backup for the live demo: run lookup.py if the laptop cooperates, show this if not. Read the bottom row. 60 seconds.
-->

---
layout: statement
---

# Lookup cost stays flat as the table grows

The cost depends on how full the table is, not on how many keys it holds.

<!--
Close on the contrast with the first section. 60 seconds.
-->
