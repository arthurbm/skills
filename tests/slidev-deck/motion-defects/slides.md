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

---
motionCase: placement
clicks: 3
---

<Flip :step="$clicks" :last="1" class="example">
<div data-flip>Second position</div>
</Flip>

<style>
.example:not([data-step="1"]) > div { display: none; }
</style>

<CodeWalk :steps="['First line', 'Second line']">

```py {1|2}{at:2}
x = 1
print(x)
```

</CodeWalk>

<p v-click="3">After both pieces</p>

---
motionCase: duration
clicks: 1
---

<NumberRoll :step="$clicks" :values="[1e-7, 2e-7]" />

<Travel :step="$clicks">
<svg width="200" height="60">
  <path data-travel-path d="M10 20 L160 20" />
  <circle data-travel-marker r="6" />
</svg>
</Travel>

<Flip :step="$clicks" class="move">
<div data-flip>Moving</div>
</Flip>

<style>
.move[data-step="1"] > div { margin-left: 100px }
</style>
