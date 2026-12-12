---
layout: section
---

What a hash table pays for its speed, and how to keep it low.

<!--
Last section. 10 seconds.
-->

---

# A hash table buys its flat lookup with order and spare room

<Compare
  :options="['List', 'Sorted list', 'Hash table']"
  :rows="[
    ['Finding one name in a million', 'up to a million', 'about 20', 'about 2'],
    ['Names kept in order', 'no', 'yes', 'no'],
    ['Empty slots it keeps', 'none', 'none', 'half or more'],
  ]"
  mark="Hash table"
/>

<!--
Read across the last column: fast, unordered, half empty. 30 seconds.
-->

---
source: Cormen et al., Introduction to Algorithms, 3rd ed., §11.2 and §11.4
---

# Two keys can hash to one slot, and the table needs a rule for it

<Swap :items="[
  'Chaining keeps every key that hashes to a slot in a list hung from that slot.',
  'Double hashing sends the second key on in steps whose size is a second hash of the key.',
  'Linear probing sends the second key on one slot at a time, until it finds a free one.',
]" />

<!--
Three rules, one at a time; the last is the one the rest of the section follows.

[click] Double hashing.

[click] Linear probing: this is what the next slides cost out.

45 seconds.
-->

---
source: Knuth, The Art of Computer Programming, vol. 3, §6.4
---

# Hashing was in use for ten years before anyone worked out its cost

<Timeline :events="[
  { when: '1953', what: 'Luhn chains the keys that share a slot' },
  { when: '1954', what: 'Amdahl and colleagues probe on to the next free slot' },
  { when: '1956', what: 'Dumey describes the idea in print' },
  { when: '1963', what: 'Knuth works out what probing costs' },
]" />

<!--
Ten years of use before the analysis: that analysis is the next slide. 40 seconds.
-->

---
source: Cormen et al., Introduction to Algorithms, 3rd ed., §11.4
---

# The load factor alone sets the cost of a lookup

With $n$ keys in $m$ slots, the load factor is $\alpha = n/m$. A search for a missing key then takes at most

$$
\frac{1}{1 - \alpha}
$$

probes on average.

<!--
The formula is the whole argument: cost depends on alpha, not on n. 60 seconds.
-->

---
clicks: 1
source: Cormen et al., Introduction to Algorithms, 3rd ed., §11.4
---

# At nine tenths full, the bound comes to ten probes

<Flip :step="$clicks" class="bound">
<div data-flip class="bound__general">

$$
\frac{1}{1 - \alpha}
$$

</div>
<div data-flip class="bound__instance">

$$
\frac{1}{1 - 0.9} = 10
$$

</div>
</Flip>

<style>
/* The general bound fills the slide, then steps aside for its instance. */
.bound {
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  justify-items: center;
  height: 300px;
}
.bound__general,
.bound__instance {
  grid-row: 1;
  width: fit-content;
}
.bound__general {
  grid-column: 1 / 3;
  font-size: 64px;
}
.bound[data-step="1"] .bound__general {
  grid-column: 1;
  font-size: 32px;
}
.bound__instance {
  grid-column: 2;
  display: none;
  font-size: 48px;
}
.bound[data-step="1"] .bound__instance {
  display: block;
}
</style>

<!--
The bound for any table, then for this one.

[click] Put in nine tenths: ten probes.

40 seconds.
-->

---
layout: figure
image: images/probes-curve.svg
alt: Probes for a missing key against the load factor, flat until half full and steep past three quarters
source: Cormen et al., Introduction to Algorithms, 3rd ed., §11.4
---

Probes for a missing key, 1 / (1 − α): flat until the table is half full, steep past three quarters.

<!--
Let the curve land before the numbers. 30 seconds.
-->

---
source: Cormen et al., Introduction to Algorithms, 3rd ed., §11.4
---

# Past three quarters full, each lookup gets expensive fast

| Load factor $\alpha$ | Probes for a missing key |
|---|---|
| 0.25 | 1.3 |
| 0.5 | 2 |
| 0.75 | 4 |
| 0.9 | **10** |

Filling the last 15 % of the table more than doubles the cost of a lookup.

<!--
Read the last row aloud: ten probes. That is why tables grow early. 45 seconds.
-->

---
clicks: 2
source: Cormen et al., Introduction to Algorithms, 3rd ed., §11.4
---

# Filling the table from half to nine tenths multiplies the probes by five

<div class="fill">
  <p>Load factor <strong><NumberRoll :step="$clicks" :values="[0.5, 0.75, 0.9]" /></strong></p>
  <p>Probes for a missing key, on average at most <strong><NumberRoll :step="$clicks" :values="[2, 4, 10]" /></strong></p>
</div>

<style>
.fill p {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  max-width: 720px;
  margin: 24px 0;
}
.fill strong {
  font-size: 64px;
  line-height: 1;
}
</style>

<!--
Fill the table one click at a time and read both numbers: the load goes up by less than half, the probes go up fivefold.

[click] Three quarters full: four probes.

[click] Nine tenths full: ten.

40 seconds.
-->

---
clicks: 3
source: Knuth, The Art of Computer Programming, vol. 3, §6.4
---

# Chaining keeps every key that lands in a slot on a list hanging from it

<Draw :step="$clicks">
<svg class="chain" viewBox="0 0 868 300" width="868" height="300" role="img" aria-label="Three keys that hash to slot 3 of an eight-slot table, kept as a list of three nodes hanging from slot 3">
  <rect class="stroke" x="44" y="14" width="110" height="272" />
  <path class="stroke thin" d="M44 48 H154 M44 82 H154 M44 116 H154 M44 150 H154 M44 184 H154 M44 218 H154 M44 252 H154" />
  <rect class="stroke accent" x="44" y="116" width="110" height="34" />
  <g class="index">
    <text x="24" y="38" text-anchor="middle">0</text><text x="24" y="72" text-anchor="middle">1</text><text x="24" y="106" text-anchor="middle">2</text><text x="24" y="140" text-anchor="middle">3</text>
    <text x="24" y="174" text-anchor="middle">4</text><text x="24" y="208" text-anchor="middle">5</text><text x="24" y="242" text-anchor="middle">6</text><text x="24" y="276" text-anchor="middle">7</text>
  </g>
  <path data-draw="1" class="stroke accent" d="M99 133 H234" />
  <path data-draw="1" class="stroke accent" d="M224 124 L236 133 L224 142" />
  <rect data-draw="1" class="stroke" x="240" y="109" width="120" height="48" rx="6" />
  <text data-draw="1" class="key" x="300" y="142" text-anchor="middle">bob</text>
  <path data-draw="2" class="stroke" d="M360 133 H434" />
  <path data-draw="2" class="stroke" d="M424 124 L436 133 L424 142" />
  <rect data-draw="2" class="stroke" x="440" y="109" width="120" height="48" rx="6" />
  <text data-draw="2" class="key" x="500" y="142" text-anchor="middle">eve</text>
  <path data-draw="3" class="stroke" d="M560 133 H634" />
  <path data-draw="3" class="stroke" d="M624 124 L636 133 L624 142" />
  <rect data-draw="3" class="stroke" x="640" y="109" width="120" height="48" rx="6" />
  <text data-draw="3" class="key" x="700" y="142" text-anchor="middle">ray</text>
</svg>
</Draw>

<style>
/* Each token has a fallback, so the figure keeps its strokes under a theme
   that does not define the template's tokens. */
.chain {
  display: block;
  margin-top: 8px;
}
.chain .stroke {
  fill: none;
  stroke: var(--color-text, currentColor);
  stroke-width: var(--figure-stroke-width, 2px);
  stroke-linecap: round;
  stroke-linejoin: round;
}
.chain .stroke.thin {
  stroke: var(--color-text-muted, currentColor);
  stroke-width: calc(var(--figure-stroke-width, 2px) / 2);
}
.chain .stroke.accent {
  stroke: var(--color-accent, var(--slidev-theme-primary));
}
.chain text {
  fill: currentColor;
  color: var(--color-text, currentColor);
}
.chain .key {
  font-size: 24px;
}
.chain .index text {
  font-size: 18px;
  color: var(--color-text-muted, currentColor);
}
</style>

<!--
Three keys hash to slot 3. Chaining gives the slot a list, and each key that lands there joins it.

[click] bob.

[click] eve.

[click] ray: a lookup for any of them goes to slot 3 and reads down the list.

40 seconds.
-->

---
clicks: 3
---

# A collision sends the key on to the next free slot

<StepFigure :step="$clicks" :stages="['grace hashes to 3', '3 holds ada', '4 holds alan', '5 is free: grace']" />

<!--
Walk grace along the table, one slot per click.

[click] Slot 3 is taken.

[click] So is slot 4.

[click] Slot 5 is free: that is where grace lives now, and where the next lookup will walk to.

40 seconds.
-->

---
clicks: 3
source: Cormen et al., Introduction to Algorithms, 3rd ed., §11.4
---

# Probing piles keys into runs, and a key that lands in a run walks to its end

<Zoom :step="$clicks" :width="868" :height="320" :regions="[[60, 110, 448, 165], [436, 110, 448, 165], [0, 0, 868, 320]]" label="A sixteen-slot table with a run of six keys in slots 2 to 7 and two keys alone in slots 10 and 13">
  <g class="runs">
    <rect class="cell taken" x="134" y="130" width="300" height="56" />
    <rect class="cell taken" x="534" y="130" width="50" height="56" />
    <rect class="cell taken" x="684" y="130" width="50" height="56" />
    <rect class="stroke" x="34" y="130" width="800" height="56" />
    <path class="stroke thin" d="M84 130 V186 M134 130 V186 M184 130 V186 M234 130 V186 M284 130 V186 M334 130 V186 M384 130 V186 M434 130 V186 M484 130 V186 M534 130 V186 M584 130 V186 M634 130 V186 M684 130 V186 M734 130 V186 M784 130 V186" />
    <text class="key" x="159" y="164">ada</text><text class="key" x="209" y="164">bob</text><text class="key" x="259" y="164">eve</text>
    <text class="key" x="309" y="164">kai</text><text class="key" x="359" y="164">max</text><text class="key" x="409" y="164">ray</text>
    <text class="key" x="559" y="164">lin</text><text class="key" x="709" y="164">sam</text>
    <g class="index">
      <text x="59" y="212">0</text><text x="109" y="212">1</text><text x="159" y="212">2</text><text x="209" y="212">3</text>
      <text x="259" y="212">4</text><text x="309" y="212">5</text><text x="359" y="212">6</text><text x="409" y="212">7</text>
      <text x="459" y="212">8</text><text x="509" y="212">9</text><text x="559" y="212">10</text><text x="609" y="212">11</text>
      <text x="659" y="212">12</text><text x="709" y="212">13</text><text x="759" y="212">14</text><text x="809" y="212">15</text>
    </g>
    <path class="stroke accent" d="M136 226 V234 H432 V226" />
    <text class="note" x="134" y="262">land at 2, walk to 8</text>
    <text class="note" x="534" y="262">land alone, stop at once</text>
  </g>
</Zoom>

<style>
.runs .stroke {
  fill: none;
  stroke: var(--color-text, currentColor);
  stroke-width: var(--figure-stroke-width, 2px);
  stroke-linejoin: round;
}
.runs .stroke.thin {
  stroke: var(--color-text-muted, currentColor);
  stroke-width: calc(var(--figure-stroke-width, 2px) / 2);
}
.runs .stroke.accent {
  stroke: var(--color-accent, var(--slidev-theme-primary));
}
.runs .cell.taken {
  fill: var(--color-accent, var(--slidev-theme-primary));
  opacity: 0.16;
}
.runs text {
  fill: currentColor;
  color: var(--color-text, currentColor);
  font-size: 18px;
}
.runs .key,
.runs .index text {
  text-anchor: middle;
}
.runs .index text {
  color: var(--color-text-muted, currentColor);
}
</style>

<!--
From afar the table is half empty. Up close, the keys sit together.

[click] Six keys in a row: a new key that lands anywhere in it walks to slot 8, and makes the run longer.

[click] Over here the keys are alone: a key that lands here stops at once.

[click] Back out: the same table, one run long and costly, the rest cheap.

60 seconds.
-->

---

# Each probe steps to the next slot until it finds the key or a gap

<CodeWalk :steps="[
  'Takes the table and the key to look for.',
  'Starts at the slot the key hashes to.',
  'Moves one slot on, wrapping round at the end, while the slot holds another key.',
  'Returns the key, or None when it stops at a gap: the key is not in the table.',
]">

```py {1|2|3-4|5}
def find(table, key):
    i = slot(key, len(table))
    while table[i] is not None and table[i] != key:
        i = (i + 1) % len(table)
    return table[i]
```

</CodeWalk>

<!--
A table with at least one gap and no deletions.

[click] Compute the start slot.

[click] Walk past other keys and wrap at the end.

[click] Return the key or None.

50 seconds.
-->

---
clicks: 3
source: Cormen et al., Introduction to Algorithms, 3rd ed., §11.4
---

# Each term of the probing formula is a line of the lookup

$$
h(k, i) = (\htmlClass{probe-hash}{h'(k)} + \htmlClass{probe-count}{i}) \htmlClass{probe-wrap}{\bmod m}
$$

```py
def find(table, key):
    start = hash(key)
    for i in range(len(table)):
        j = (start + i) % len(table)
        if table[j] in (None, key):
            return table[j]
```

<Connect :step="$clicks" :links="[['.probe-hash', '.line:nth-of-type(2)', 'bottom', 'right'], ['.probe-count', '.line:nth-of-type(3)', 'bottom', 'right'], ['.probe-wrap', '.line:nth-of-type(4)', 'bottom', 'right']]" />

<!--
The formula from the textbook, and the same lookup written to follow it.

[click] h-prime of k is the hash the walk starts from.

[click] i counts the probes, one more each time round the loop.

[click] And the modulo wraps the walk round the end of the table.

60 seconds.
-->

---
clicks: 3
---

# A lookup for a missing key walks on until it meets an empty slot

<Travel :step="$clicks">
<svg class="walk" viewBox="0 0 868 240" width="868" height="240" role="img" aria-label="A lookup for kim, which hashes to slot 3, steps past ada, alan and grace in slots 3 to 5 and stops at the empty slot 6">
  <path data-travel-path class="route" d="M386 82 C 410 32, 458 32, 482 82 C 506 32, 554 32, 578 82 C 602 32, 650 32, 674 82" />
  <rect class="stroke" x="50" y="110" width="768" height="70" />
  <path class="stroke thin" d="M146 110 V180 M242 110 V180 M338 110 V180 M434 110 V180 M530 110 V180 M626 110 V180 M722 110 V180" />
  <text class="key" x="386" y="154">ada</text>
  <text class="key" x="482" y="154">alan</text>
  <text class="key" x="578" y="154">grace</text>
  <g class="index">
    <text x="98" y="210">0</text><text x="194" y="210">1</text><text x="290" y="210">2</text><text x="386" y="210">3</text>
    <text x="482" y="210">4</text><text x="578" y="210">5</text><text x="674" y="210">6</text><text x="770" y="210">7</text>
  </g>
  <g data-travel-marker class="probe">
    <circle r="10" />
    <text y="-20">kim</text>
  </g>
</svg>
</Travel>

<style>
.walk {
  display: block;
  margin-top: 24px;
  overflow: visible;
}
.walk .route {
  fill: none;
  stroke: none;
}
.walk .stroke {
  fill: none;
  stroke: var(--color-text, currentColor);
  stroke-width: var(--figure-stroke-width, 2px);
  stroke-linejoin: round;
}
.walk .stroke.thin {
  stroke: var(--color-text-muted, currentColor);
  stroke-width: calc(var(--figure-stroke-width, 2px) / 2);
}
.walk text {
  fill: currentColor;
  color: var(--color-text, currentColor);
  text-anchor: middle;
}
.walk .key {
  font-size: 24px;
}
.walk .index text {
  font-size: 18px;
  color: var(--color-text-muted, currentColor);
}
.walk .probe circle {
  fill: var(--color-accent, var(--slidev-theme-primary));
}
.walk .probe text {
  font-size: 20px;
  font-weight: 600;
}
</style>

<!--
kim was never stored, and hashes to slot 3. Follow the lookup.

[click] ada is not kim: next slot.

[click] alan is not kim: next.

[click] Slot 6 is empty, so kim is not in the table: four probes to say no.

40 seconds.
-->

---

# Growing the table before it fills keeps every lookup short

<div class="window">
  <p>A table kept under half full needs about two probes for a missing key.</p>
  <p v-click class="rise">Doubling it when it passes half full keeps it there.</p>
</div>

<style>
.window {
  height: 120px;
  overflow: hidden;
}
.rise {
  transition: transform 0.3s ease, opacity 0.3s ease;
}
.rise.slidev-vclick-hidden {
  transform: translateY(80px);
}
</style>

<!--
Ask how to keep the load low as keys arrive.

[click] Double the capacity and reinsert the keys.

30 seconds.
-->

---
layout: takeaways
---

# A hash table finds a key in the same time at any size, while it stays half empty

1. The key computes its own slot, so nothing is searched.
2. The cost of a lookup follows the load factor, not the number of keys.
3. Grow the table before it is half full.

::link::

<QrLink url="https://en.wikipedia.org/wiki/Hash_table" />

<!--
Leave this up for questions; the code leads to further reading. 30 seconds.
-->
