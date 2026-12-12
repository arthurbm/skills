# skills

Agent skills by Arthur Brito Medeiros, in the [Agent Skills](https://skills.sh) format: each skill is a folder with a `SKILL.md` for agents such as Claude Code, Codex and Cursor.

## Install

One skill:

```bash
npx skills add arthurbm/skills --skill <name>
```

Every skill in the repository:

```bash
npx skills add arthurbm/skills
```

## Skills

| Skill | What it does |
|---|---|
| [`slidev-deck`](skills/slidev-deck/SKILL.md) | Makes, revises and presents a Slidev Presentation, from where it will be seen to the day it is given, measuring every slide at every click before calling it done. |
| [`study-notebook`](skills/study-notebook/SKILL.md) | Teaches a topic over many sessions, publishing Lessons and References in a Notebook site with interactive practice. |

## Layout

Each skill lives in `skills/<name>/`. A skill derived from someone else's work carries a `CREDITS.md` with what came from where and the upstream license.

## Checks

```bash
pnpm check
```

Runs every check in `tests/` with Node's own test runner. The checks use real tools in temporary folders outside the repository: the `skills` CLI installs this repository into an empty project, and Slidev builds Presentations assembled from `slidev-deck`'s template. They need Node 22 or later, pnpm, `agent-browser` on PATH with its browser installed (`npm install -g agent-browser` then `agent-browser install`), and a network connection the first time, to fetch the CLI, Slidev and the Chromium that Slidev exports with. [`tests/slidev-deck/README.md`](tests/slidev-deck/README.md) says what the `slidev-deck` checks cover.

## License

[MIT](LICENSE).
