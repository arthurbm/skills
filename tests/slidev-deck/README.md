# `slidev-deck` checks

Two seams, both observed from outside, the way a person or a browser meets the skill:

- **`install.test.mjs`: the skill as someone installs it.** The `skills` CLI (pinned in `support.mjs`) installs this repository into an empty temporary project. The check expects `study-notebook` and `slidev-deck` and none of the vendored skills in `.agents/skills/`, the template copied whole (dotfiles and nested folders included), and every link in the installed skill's Markdown leading somewhere.
- **`context.test.mjs`: the context file.** The same two Presentations, assembled but not built: the scaffold carries `PRESENTATION.md` blank (every field and section holds only guidance comments), the sample carries it filled with the same fields and sections, and the minutes of the sample's outline add up to its Duration.
- **`sample.test.mjs`: Presentations made from the template.** Two are assembled in temporary folders: the **scaffold**, the template alone, as an agent first copies it, and the **sample**, the template with the content in `sample/`. Each is installed with pnpm and built by Slidev, then read through Slidev's own parser: it runs with no theme, every slide after the cover comes from one section file in `pages/`, every section file is imported, and no file or text from Slidev's starter project is left.

## The sample Presentation

`sample/` holds content, not a Presentation: `assemble()` in `support.mjs` copies the template, then each top-level entry of `sample/` replaces the template's entry of the same name. It lives outside the skill's folder so that installing the skill does not bring it.

The sample's job is to exercise every part of the template: when the template gains a layout or a component, a slide in the sample uses it.
