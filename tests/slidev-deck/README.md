# Slidev checks

Run commands from the repository root. See [setup and the local privacy hook](../../README.md#run-the-checks).

| Command | When to use it |
| --- | --- |
| `pnpm check` | Default local and CI checks. No browser required. |
| `pnpm check:full` | Essentials plus integration checks for rendering, interaction, measurement and delivery. |
| `node --test tests/slidev-deck/kit-clicks.full.test.mjs` | One suite during development. Substitute any test file. |

The runner discovers `*.test.mjs` under `tests/`. Use the `.full.test.mjs` suffix for optional checks and keep their expensive setup in those files. Up to three files run together. Tests within each file run in order.

## Essentials

- `install` uses the pinned skills CLI to install the published skills in an empty project. It checks the copied template, Presets and Kit byte for byte, and follows local links and heading anchors in the installed Slidev documentation.
- `sample` builds an empty scaffold and the example from that installed template with pnpm. Slidev's parser checks the section imports, layouts and theme.
- `contracts` checks Kit discovery, package declarations, the reference and the [theme independence of components](../../docs/adr/0001-slidev-deck-ships-a-template-not-a-theme.md).
- `context` checks that the scaffold has a blank agreement and the example fills the same fields.
- `presets` checks each token file, Setting, contrast and the bare Preset's font imports.

## Optional suites

| File prefix | What it exercises |
| --- | --- |
| `package-paths` | References into packages as published on npm. |
| `measure` | Slide and click coverage, deliberate defects, scaled thresholds, screenshots and agreement between agent-browser and Playwright. |
| `presets` | The example under every Preset, with matching content and click states, plus a dark stage build. |
| `structure` | Layouts, section trails, images, code colours and stepped figures across bare, dark stage and apple-basic. Also builds and measures apple-basic. |
| `kit` | Static pieces, including a real QR decoder and a check for external requests. |
| `kit-clicks` | Predict, CodeWalk and Swap going forward, going back and opening a click directly. |
| `kit-motion` | Settled click states, fast navigation, reduced motion, the stacked print view, and component behaviour such as Connect in presenter mode and Flip at two viewport sizes. |
| `delivery` | Backup PDF, speaker notes excluded from the built site, and files selected by the Vercel client for upload. No deployment. |

The three Kit suites exercise behaviour once on bare. The Preset and structure suites check compatibility. For apple-basic the runner removes the template's styles, applies the external theme and uses its 17.6 px body and 12 px code floors. The Presets keep the default floors.

## Fixtures and failures

`sample/` holds only the example content. In `support.mjs`, `assemble()` copies the template, replaces its top-level entries with matching entries from the example, then copies the Kit pieces used by the slides and adds their declared packages. A `sample/components/` folder would replace the template's components. Add new components to the template or Kit, use them in the example and describe Kit pieces in the Kit reference.

Add a measurement regression to `defects/` with `defect:` and an optional `defectClick:`. A slide without a declaration must pass. For motion regressions use `motion-defects/` and `motionDefect:`. Each check must identify its own deliberate failures.

`sample.mjs` shares matching installations, servers and measurements within one run. Each suite has its own browser. The runner removes temporary projects on exit. For failed interactive browser tests, look under `.scratch/check-failures/` for a screenshot and a log with the variant, URL, recent navigation, browser errors and server output. Files stay local and may contain private paths.
