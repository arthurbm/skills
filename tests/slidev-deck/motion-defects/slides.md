---
title: Motion that breaks the rules
theme: none
canvasWidth: 980
layout: cover
---

# Motion that breaks the rules

<!--
Each slide after this one holds a piece that breaks one rule of motion and
declares it: `motionDefect:` names the check that must flag it.
-->

---
clicks: 2
motionDefect: forward-back
---

# A count kept by the piece, not taken from the click

<Tally :step="$clicks" />

---
clicks: 1
motionDefect: reduced-motion
---

# A piece that moves the same under reduced motion

<Restless :step="$clicks" />

---
motionDefect: print
---

# A piece that animates in as it appears

<Late />
