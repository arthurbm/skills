---
layout: section
---

Why looking up a name gets slower as the list grows.

<!--
Name the problem in one line. 10 seconds.
-->

---

# Searching a list gets slower with every item added

A list of a million names takes up to a million comparisons to answer "is this name here?".

<!--
Start from the cost the audience already feels. 60 seconds.
-->

---
source: Knuth, The Art of Computer Programming, vol. 3, §6.1
---

# Sorting helps, but each lookup still grows with the list

Binary search halves the list at every step: a million names take about twenty comparisons.

<!--
Twenty is good, but it still grows. 60 seconds.
-->
