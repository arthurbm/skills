---
layout: section
---

Why looking up a name gets slower as the list grows.

<!--
Name the problem in one line. 10 seconds.
-->

---

# We can start the search close to the key

<Outline />

<!--
The route, with where we are marked. 30 seconds.
-->

---
source: Knuth, The Art of Computer Programming, vol. 3, §6.1
---

# Searching a list gets slower with every item added

A list of a million names takes up to a million comparisons to answer "is this name here?".

<!--
Start from the cost the audience already feels. 60 seconds.
-->

---
source: Knuth, The Art of Computer Programming, vol. 3, §6.2.1
---

# Sorting helps, but each lookup still grows with the list

Binary search halves the list at every step: a million names take about twenty comparisons.

<!--
Twenty is good, but it still grows. 60 seconds.
-->

---
layout: figure
image: images/phone-book.jpg
alt: A printed phone book open near the middle
---

A phone book is a sorted list: open it near the middle, then halve from there.

<!--
The photograph is not in the Presentation yet: this slide shows what a missing image looks like. 20 seconds.
-->
