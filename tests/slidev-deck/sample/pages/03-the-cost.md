---
layout: section
---

What a hash table pays for its speed, and how to keep it low.

<!--
Last section. 10 seconds.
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

# Each probe steps to the next slot until it finds the key or a gap

```py {1|2|3-4|5}
def find(table, key):
    i = slot(key, len(table))
    while table[i] is not None and table[i] != key:
        i = (i + 1) % len(table)
    return table[i]
```

<!--
One click per line group: the start slot, the walk, the answer. 60 seconds.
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
The second line rises into place at the click. 40 seconds.
-->
