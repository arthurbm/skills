---
layout: section
---

What a hash table pays for its speed, and how to keep it low.

<!--
Last section. 10 seconds.
-->

---
source: lookup.py and Knuth, vol. 3, §6.2.1
---

# Our table trades space and sorted order for speed

<Compare
  :options="['List', 'Sorted list', 'Hash table']"
  :rows="[
    ['Missing ID, a million keys', 'a million', 'about 20', '2 in our run'],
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
Three ways to handle collisions.

[click] Double hashing.

[click] Linear probing walks in order. Compare it later with a random probe order.

45 seconds.
-->

---
source: CompHist, Data Structures
---

# Hashing went from an internal memo to print in three years

<Timeline :events="[
  { when: '1953', what: 'Luhn describes chaining in an IBM memo' },
  { when: '1956', what: 'Dumey publishes a hashing method' },
  { when: '1957', what: 'Peterson names open addressing' },
]" />

<!--
Open addressing keeps keys in the table and probes other slots on a collision. 40 seconds.
-->

---
source: Cormen et al., Introduction to Algorithms, 3rd ed., §11.4
---

# With uniform hashing, load bounds the average miss cost

With $n$ keys in $m$ slots, the load factor is $\alpha = n/m$. Uniform hashing gives each key a random permutation of the slots. For $\alpha < 1$, a miss takes at most

$$
\frac{1}{1 - \alpha}
$$

probes on average.

<!--
Every order is equally likely. Linear probing checks consecutive slots, so this bound does not apply to it. 60 seconds.
-->

---
clicks: 1
source: Cormen et al., Introduction to Algorithms, 3rd ed., §11.4
---

# At 90% load, uniform hashing bounds the mean at ten probes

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
The upper bound on the mean for a miss under uniform hashing.

[click] Put in nine tenths: ten probes.

40 seconds.
-->

---
layout: figure
image: images/probes-curve.svg
alt: Upper bound on mean probes for a miss with uniform hashing, rising from two at half load to ten at 90%
source: Cormen et al., Introduction to Algorithms, 3rd ed., §11.4
---

Uniform hashing gives this upper bound on mean probes for a missing key.

<!--
Let the curve land before the numbers. 30 seconds.
-->

---
source: Cormen et al., Introduction to Algorithms, 3rd ed., §11.4
---

# The bound for uniform hashing rises steeply past 75%

| Load factor $\alpha$ | Upper bound on mean probes for a miss |
|---|---|
| 0.25 | $4/3$ |
| 0.5 | 2 |
| 0.75 | 4 |
| 0.9 | **10** |

From 75% to 90% load, the bound rises from four to ten probes.

<!--
Read the last row aloud: ten probes. That is why tables grow early. 45 seconds.
-->

---
clicks: 2
source: Cormen et al., Introduction to Algorithms, 3rd ed., §11.4
---

# The uniform hashing bound grows fivefold from 50% to 90%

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
Load rises by 40 percentage points, or 80%. The bound rises fivefold.

[click] Three quarters full: four probes.

[click] Nine tenths full: ten.

40 seconds.
-->

---
clicks: 3
source: Cormen et al., Introduction to Algorithms, §11.2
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
source: Cormen et al., Introduction to Algorithms, §11.4
---

# Linear probing takes the next free slot after a collision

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
source: Princeton COS 226, Hash Tables, linear probing
---

# Linear probing can make long runs even at half load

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
    <text class="note" x="534" y="262">one key, then a gap</text>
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
For linear probing with random starts a half-full table averages about 2.5 probes per miss. Runs explain the difference.

[click] Six keys in a row: a new key that lands anywhere in it walks to slot 8, and makes the run longer.

[click] A miss starting on an isolated key stops one slot later.

[click] Back out: the same table, one run long and costly, the rest cheap.

60 seconds.
-->

---
source: Cormen et al., Introduction to Algorithms, §11.4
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
    i = hash(key) % len(table)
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
source: Cormen et al., Introduction to Algorithms, §11.4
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
source: Cormen et al., Introduction to Algorithms, Theorem 11.6
---

# Growing early keeps the average miss cost low under uniform hashing

<div class="window">
  <p>At half load, a miss averages at most two probes.</p>
  <p v-click class="rise">Double the capacity and reinsert the keys to lower the load.</p>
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
source: Cormen et al., Introduction to Algorithms, §11.4
---

# Spare slots and well-spread probes keep searches short

1. The hash chooses where the search starts.
2. Collisions can force more probes.
3. Grow early to leave gaps.

::link::

<QrLink url="https://en.wikipedia.org/wiki/Hash_table" />

<!--
Leave this up for questions; the code leads to further reading. 30 seconds.
-->
