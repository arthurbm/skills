# `slidev-deck` ships a template, not a theme

The visual base of a Presentation is a set of template files inside the skill, copied into the project and run with `theme: none`. The template fixes structure (folders, token roles, footer, code theme, measurement script) and leaves palette, fonts and visual metaphor to each Presentation. We chose this because the three Presentations the skill was distilled from each needed a different identity, because half the CSS of the best one existed to undo an installed theme, and because one `npx skills add` then delivers everything with no second package to version.

## Considered Options

- **An npm theme (`slidev-theme-*`)**: updates centrally and works for people who do not use an agent, but it gives every Presentation the same look and adds a package to publish and keep in step with the skill. Revisit when one look has been reused, unchanged, in two or three Presentations: that look becomes a theme.
- **A recipe in prose, with no files**: nothing to keep in sync, but the agent rebuilds the same footer, tokens and measurement script every time, and they drift.

## Consequences

Components the skill ships cannot rely on the template's tokens or classes: a Presentation may keep another theme, so each component carries its own style and reads colour and font from whatever theme is active.
