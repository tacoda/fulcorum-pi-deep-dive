# Deep Dive — Coding with pi

A five-hour, hands-on deep dive on using **pi** (the coding agent published
as `@earendil-works/pi-coding-agent`) as a coding harness, then proving its
extension surfaces build a general, non-coding harness too.

`agent = model + harness`. Pi keeps a minimal core and exposes the rest of
the harness as files you edit: context files, prompt templates, skills,
extensions, settings, and themes. This workshop drives pi against a real
repo and shapes each of those surfaces around it.

## What you build

- A driven pi session against `example/` — a tiny dependency-free Node CLI
  (`text-stats`) with a full `.pi/` scaffold you read and extend.
- A shipped code change (`lineCount` + a `--lines` flag) landed through a
  verify loop and a `tool_call` gate.
- A working mental model of pi's five extension surfaces, and which one each
  workflow belongs in.
- The through-line to a general harness: how the same surfaces, with the
  coding tools stripped and a URL in front, become a SQL-analytics service.

The `example/` repo is self-contained and original — nothing is cloned from
the reference repos. It runs on Node alone (`node --test`, ES modules), so
there is no Python or dependency install.

## Learning objectives

By the end you can:

1. Drive pi in all four run modes (interactive, print, JSON events, RPC) and
   pick the right one per task.
2. Shape pi with all five primitives — context file, prompt template, skill,
   extension, setting/theme — and defend which primitive fits a workflow.
3. Gate output with a tool allowlist and a `tool_call` hook, and verify work
   with a sensor-and-gate loop.
4. Recover from a bad turn using the session tree, steering, and compaction,
   and state what the one-line shortcut costs.
5. Explain how the identical surfaces compose into a general, non-coding
   harness packaged as a service.

## Prerequisites

- **pi coding agent** installed and authenticated:
  ```shell
  npm install -g --ignore-scripts @earendil-works/pi-coding-agent
  export ANTHROPIC_API_KEY=sk-ant-...     # or run /login for a subscription
  ```
- **Node 18+** (the example uses the built-in `node --test` runner and ES
  modules). Check with `node --version`.
- Comfort in a terminal and reading small TypeScript and Markdown files. No
  prior pi experience assumed.
- Optional, for Segment 5 only: **Docker**, if you want to run the
  SQL-service belts locally rather than read them.

## Setup (Segment 0, off the clock)

```shell
cd example
node --test          # expect: pass 3
node src/cli.js AGENTS.md    # expect: words / chars printed
pi --verbose         # trust the project when prompted; read what loaded
```

If the tests pass and `pi --verbose` lists the loaded extension, skill,
prompts, and theme, you are ready.

## Files

- `workshop.md` — the timed 5-hour guide. Start here.
- `take-home.md` — build your own domain harness after the session.
- `example/` — the `text-stats` repo you drive pi against.
  - `src/`, `test/` — the code under change.
  - `AGENTS.md`, `.pi/APPEND_SYSTEM.md` — context files.
  - `.pi/prompts/` — `/ship`, `/explain`.
  - `.pi/skills/node-project/` — an on-demand skill.
  - `.pi/extensions/example-project.ts` — a tool, a command, and a gate.
  - `.pi/themes/text-stats.json`, `.pi/settings.json` — knobs.

## The clock

| Time | Segment |
|---|---|
| 0:00–0:55 | 1. Drive pi on a repo |
| 0:55–2:00 | 2. The extension surfaces: five primitives |
| 2:00–2:15 | Break |
| 2:15–3:10 | 3. Gates and verification |
| 3:10–4:05 | 4. Recovery, bounds, and the shortcut |
| 4:05–5:00 | 5. Proof it generalizes: the SQL-analytics service |
