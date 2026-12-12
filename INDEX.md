# slidev-deck PR assets

Rendered live from commit 7a5ae97 (`slidev-deck-review-fixes`), 2026-12-12. Canvas 980x552, screenshots at 2x, downscaled into the grids.

- `presets.png` (1800x2679; 1.21 MB): The five Presets (bare, dark-stage, swiss, drafting-board, whiteboard), one row each with its name beside it: the cover (slide 1) and the table slide (slide 20).
- `presets-figure.png` (1800x1869; 406 KB): The figure slide "These three keys hash to different slots" (slide 9) under each of the five Presets, captioned. Split from presets.png to keep text readable at 900 px.
- `any-theme.png` (1800x1697; 303 KB): Structure components under bare, dark-stage and apple-basic (no template styles), one row per theme: the section opener with its progress trail (slide 7) and the statement layout (slide 12).
- `any-theme-stepped.png` (1800x1304; 228 KB): The stepped figure (StepFigure, slide 23) at its last click under bare, dark-stage and apple-basic.
- `kit-content-1.png` (1800x1304; 352 KB): Kit content pieces under dark-stage: Outline (slide 3), Compare (14), Timeline (16), Terminal (11).
- `kit-content-2.png` (1800x1304; 451 KB): Kit content pieces under dark-stage: Takeaways + QrLink (slide 29, one slide), Predict with its answer revealed (10, click 1), CodeWalk at click 2 of 3 (25), Swap at click 1 of 2 (15).
- `draw.gif` (720x406, 428 frames, 17.1 s; 469 KB): Draw (slide 22), dark-stage: three clicks forward, then three back.
- `draw.mp4` (720x406, 17.1 s; 72 KB): the same recording as draw.gif, H.264 at 25 fps.
- `travel.gif` (720x406, 430 frames, 17.2 s; 782 KB): Travel (slide 27), dark-stage: three clicks forward, then three back.
- `travel.mp4` (720x406, 17.2 s; 105 KB): the same recording as travel.gif, H.264 at 25 fps.
- `connect.gif` (720x406, 427 frames, 17.1 s; 550 KB): Connect (slide 26), dark-stage: three clicks forward, then three back.
- `connect.mp4` (720x406, 17.1 s; 104 KB): the same recording as connect.gif, H.264 at 25 fps.
- `flip.gif` (720x406, 166 frames, 6.6 s; 375 KB): Flip (slide 18), dark-stage: one click forward, then back.
- `flip.mp4` (720x406, 6.6 s; 49 KB): the same recording as flip.gif, H.264 at 25 fps.
- `zoom.gif` (720x406, 256 frames, 17.1 s; 3.50 MB): Zoom (slide 24), dark-stage: three clicks forward, then three back (15 fps to stay under 4 MB).
- `zoom.mp4` (720x406, 17.1 s; 608 KB): the same recording as zoom.gif, H.264 at 25 fps.
- `number-roll.gif` (720x406, 296 frames, 11.8 s; 538 KB): NumberRoll (slide 21), dark-stage: two clicks forward, then two back.
- `number-roll.mp4` (720x406, 11.8 s; 95 KB): the same recording as number-roll.gif, H.264 at 25 fps.
- `backdrop.gif` (720x406, 91 frames, 11.4 s; 3.11 MB): Backdrop on the cover (slide 1), dark-stage: about 11 s of its slow drift; no clicks (8 fps, 48 colours to stay under 4 MB).
- `backdrop.mp4` (720x406, 11.4 s; 379 KB): the same recording as backdrop.gif, H.264 at 25 fps.
- `measure-defects.txt` (39 lines; 2 KB): Exact output of `node scripts/measure.mjs` on the deliberately defective content (tests/slidev-deck/defects), agent-browser; exit 1, 12 findings.
- `measure-clean.txt` (2 lines; 73 B): Exact output of `node scripts/measure.mjs --url <dev server>` on the real sample (bare), agent-browser; exit 0, clean.
- `sample-dark-stage.pdf` (29 pages, 735x414 pt; 214 KB): The template's `pnpm export` of the whole sample under dark-stage: 29 pages, one per slide, each at its final click.
- `sample-contact-sheet.png` (1800x1157; 540 KB): All 29 slides of the sample under dark-stage at their final click, in reading order, numbered.
- `INDEX.md`: this file.
