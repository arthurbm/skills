# `slidev-deck` checks

Two seams, both observed from outside, the way a person or a browser meets the skill:

- **`install.test.mjs`: the skill as someone installs it.** The `skills` CLI (pinned in `support.mjs`) installs this repository into an empty temporary project. The check expects `study-notebook` and `slidev-deck` and none of the vendored skills in `.agents/skills/`, the template copied whole (dotfiles and nested folders included), and every link in the installed skill's Markdown leading somewhere.
- **`sample.test.mjs`: Presentations made from the template.** Two are assembled in temporary folders: the **scaffold**, the template alone, as an agent first copies it, and the **sample**, the template with the content in `sample/`. Each is installed with pnpm and built by Slidev, then read through Slidev's own parser: it runs with no theme, every slide after the cover comes from one section file in `pages/`, every section file is imported, and no file or text from Slidev's starter project is left.
- **`measure.test.mjs`: the measurement, as the template ships it.** The script in `template/scripts/` runs on Presentations assembled in temporary folders, against Slidev's own dev server and a real browser, once with `agent-browser` and once with Playwright. The sample must measure clean at every slide and click; the defective content in `defects/` must give exactly the findings its slides declare; both browsers must give the same findings; floors and thresholds set in the headmatter must replace the defaults; screenshots must appear only when asked for.

## The sample Presentation

`sample/` holds content, not a Presentation: `assemble()` in `support.mjs` copies the template, then each top-level entry of `sample/` replaces the template's entry of the same name. It lives outside the skill's folder so that installing the skill does not bring it.

The sample's job is to exercise every part of the template: when the template gains a layout or a component, a slide in the sample uses it.

## The defective content

`defects/` is assembled the same way. It proves the measurement script, which is both a deliverable and the instrument: each slide after the cover holds one deliberate defect and declares it in its frontmatter, with `defect:` naming the check that must report it and `defectClick:` the click it appears at (0 when left out). A slide with no `defect:` must measure clean. To prove a new check, add a slide with the defect and its declaration.

The sample, in turn, holds each known false positive (rendered math, code dimmed outside its highlight, a step translated while hidden), so measuring it clean proves none is reported.
