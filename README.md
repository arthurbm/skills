# Agent skills for presenting and learning

Build a Slidev Presentation for a specific audience or study a topic over several sessions. These [Agent Skills](https://skills.sh) by Arthur Brito Medeiros work with coding agents such as Claude Code, Codex and Cursor.

| Skill | What you get |
| --- | --- |
| [`slidev-deck`](skills/slidev-deck/SKILL.md) | A new or revised Slidev Presentation with speaker notes, readability checks at every click and a backup PDF. |
| [`study-notebook`](skills/study-notebook/SKILL.md) | A published Notebook with interactive Lessons, quick References and a study plan that picks up where you left off. |

## Install

From the project where you want to use a skill, run the command for that skill.

```sh
npx skills add arthurbm/skills --skill slidev-deck
```

```sh
npx skills add arthurbm/skills --skill study-notebook
```

To install both, run `npx skills add arthurbm/skills --skill '*'`.

## Try it

### Prepare a Presentation

> Use slidev-deck to explain how a hash table finds a key. I have 20 minutes in a classroom with a projector. The students know lists and sorting but haven't studied hashing.

You review the outline, then preview three slides before the agent writes the rest. To revise an existing Presentation, start in the folder containing `slides.md` and describe what you want to change.

See the [outline and timing](tests/slidev-deck/sample/PRESENTATION.md) and [section files](tests/slidev-deck/sample/pages/) for this example.

### Start a Notebook

> Use study-notebook to teach me how to read SQL query plans. I can write joins, but I can't tell why a query is slow. I have 20 minutes a day.

The agent uses your goal to plan the Lessons. Each Lesson pairs an interactive example with practice and feedback. Return to the same workspace for your next session so the agent can use your progress to choose what to cover next.

The [Notebook setup guide](skills/study-notebook/NOTEBOOK-SCAFFOLD.md) covers creating and deploying the site. If you want a private Notebook, set up access controls before publishing the first Lesson.

## Working on this repository

Each skill lives in [`skills/`](skills/) and starts with a `SKILL.md`. Skills adapted from other work include a `CREDITS.md` with the original sources and licenses.

### Run the checks

You'll need Node.js 22 or later, pnpm and `agent-browser` on your PATH. If you haven't set up the browser yet, run these commands once.

```sh
npm install -g agent-browser
agent-browser install
```

From the repository root, run the full suite.

```sh
pnpm check
```

The checks install the skills in a temporary project, build sample Presentations and test them in a browser. The first run needs network access to download the skills CLI, Slidev and Chromium. See [test coverage and individual checks](tests/slidev-deck/README.md).

## License

[MIT](LICENSE)
