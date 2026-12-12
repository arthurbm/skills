# A slide with nothing wrong on it

One short line of text, well inside the slide.

---
defect: overflow
---

# Sixteen items do not fit on one slide

- The first item of a list that is far too long
- The second item
- The third item
- The fourth item
- The fifth item
- The sixth item
- The seventh item
- The eighth item
- The ninth item
- The tenth item
- The eleventh item
- The twelfth item
- The thirteenth item
- The fourteenth item
- The fifteenth item
- The sixteenth item

---
defect: overflow
defectClick: 1
---

# The overflow appears only at the first click

A short paragraph, shown from the start.

<div v-click>

- Revealed at the first click
- Second revealed item
- Third revealed item
- Fourth revealed item
- Fifth revealed item
- Sixth revealed item
- Seventh revealed item
- Eighth revealed item
- Ninth revealed item
- Tenth revealed item
- Eleventh revealed item
- Twelfth revealed item
- Thirteenth revealed item
- Fourteenth revealed item
- Fifteenth revealed item
- Sixteenth revealed item

</div>

---
defect: font-floor
---

# Small print is below the floor

<p style="font-size: 14px">This paragraph is set at 14 px, under the 24 px floor for main text.</p>

---
defect: contrast
---

# Pale grey text fades on a projector

<p style="color: #888888">This paragraph is light grey on white.</p>

---
defect: cut-code
---

# A long line of code is cut at the edge

```py
result = some_function_with_a_long_name(first_argument, second_argument, third_argument, fourth_argument)
```

---
defect: footer-collision
---

# Text pushed down reaches the footer

<div style="height: 390px"></div>

This line sits on top of the footer.

---
defect: font-floor
---

<div style="font-size:18px">Body copy inside HTML still needs the main floor.</div>

---
defect: font-floor
---

<small style="font-size:16px">A label below its own floor</small>

---
defect: cut-code
---

<pre style="width:200px;overflow:hidden;transform-origin:0 0;transform:scale(.5);font:40px monospace">123456789012</pre>

---

<pre style="width:200px;overflow:hidden;transform-origin:0 0;transform:scale(2);font:18px monospace">123456789012</pre>

---
defect: overflow
---

<div style="position:absolute;inset:0;width:1150px;height:700px;background:red"></div>

---
defect: overflow
---

<svg width="1" height="1" style="overflow:visible"><path d="M0 0 L1150 200" stroke="red"/></svg>

---
clicksStart: 2
clicks: 4
defect: font-floor
defectClick: 3
---

<p v-if="$clicks === 3" style="font-size:12px">Only the middle state fails.</p>
