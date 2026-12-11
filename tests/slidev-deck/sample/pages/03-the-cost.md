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
  height: 90px;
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
