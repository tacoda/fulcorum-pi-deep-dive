# Deep Dive — Coding with pi (5 hours)

> `agent = model + harness`. The model predicts text. The harness is
> everything that turns prediction into work: what the model reads, what it
> can reach for, what gets checked, and what happens after a failure. Most
> tools hide the harness. Pi hands it to you as files. Today you drive pi as
> a coding harness on a real repo, shape it through its extension surfaces,
> and then prove those same surfaces build a general, non-coding harness.

You'll work in `example/` — a tiny dependency-free Node CLI (`text-stats`)
with a `.pi/` scaffold already in place. You will read every file in that
scaffold, extend the code with pi, and bend pi's behavior around the repo.

---

## The spine

Pi ships a **minimal core** — four tools (`read`, `write`, `edit`, `bash`,
plus `grep`, `find`, `ls`) and a session loop — and pushes everything else
onto an **extension surface** made of files:

| Primitive         | What it is                          | Lives in             |
| ----------------- | ----------------------------------- | -------------------- |
| Context file      | Always-on repo instructions         | `AGENTS.md`, `.pi/APPEND_SYSTEM.md` |
| Prompt template   | A slash command that expands to text | `.pi/prompts/*.md`   |
| Skill             | Instructions loaded on demand       | `.pi/skills/*/SKILL.md` |
| Extension         | TypeScript: tools, commands, hooks, UI | `.pi/extensions/*.ts` |
| Setting / theme   | JSON knobs and colors               | `.pi/settings.json`, `.pi/themes/*` |

Map each onto the three levers from harness work, out loud, before you
start:

- **Narrow input** — context files, skills, the tool allowlist. What the
  model reads and can reach for.
- **Narrow output** — `tool_call` gates and a verify loop. What gets
  rejected.
- **Narrow recovery** — the session tree, steering, and bounds. The defined
  next move after a bad turn.

The whole day is: shape those files around a repo (Segments 1–4), then watch
the same files, minus the coding tools, become a service (Segment 5).

---

## The clock

| Time | Segment |
|---|---|
| 0:00–0:55 | 1. Drive pi on a repo (run modes, context, the session tree) |
| 0:55–2:00 | 2. The extension surfaces: five primitives |
| 2:00–2:15 | Break |
| 2:15–3:10 | 3. Gates and verification (narrow output) |
| 3:10–4:05 | 4. Recovery, bounds, and the shortcut |
| 4:05–5:00 | 5. Proof it generalizes: the SQL-analytics service |

Segment 0 is setup and runs off the clock. The five segments plus the break
sum to exactly 5:00.

---

## Segment 0 — Setup (off the clock)

From the README: install pi, export a key, and confirm the smoke test.

```shell
npm install -g --ignore-scripts @earendil-works/pi-coding-agent
export ANTHROPIC_API_KEY=sk-ant-...     # or /login for a subscription
cd example && node --test               # 3 tests pass
```

If `node --test` prints `pass 3`, the repo runs on your machine. You will
break and re-pass those tests on purpose later.

---

## Segment 1 — Drive pi on a repo (0:00–0:55)

### 1.1 — First session and the trust prompt (12 min)

```shell
cd example
pi --verbose
```

Because `example/.pi/` exists, pi shows a **trust prompt** on first run.
Trust gates *config loading*, not tool execution — say yes and pi loads the
extension, skill, prompts, theme, and `settings.json`. `--verbose` prints
the ancestry: which files loaded, and from where. Read that list. It is the
entire harness, enumerated.

### 1.2 — The four run modes (13 min)

The same session state runs through four transports. Try each against the
repo:

```shell
pi                                        # interactive
echo "count the words in AGENTS.md" | pi -p "follow the piped instruction"
pi --mode json -p "list the source files"     # JSONL event stream
printf '{"type":"prompt","content":"list files"}\n' | pi --mode rpc
```

Interactive is for real sessions. `-p` (print) is for scripts and CI.
`--mode json` emits every model and tool event as one JSON line. `--mode
rpc` lets another process *drive* pi. One trap: RPC framing is strict LF —
do not use Node's `readline`, which splits inside JSON payloads.

### 1.3 — Context files, A/B (12 min)

`AGENTS.md` and `.pi/APPEND_SYSTEM.md` are always-on input. Prove they earn
their rent:

```shell
pi -p "where would a --lines flag go in this repo?"
pi --no-context-files -p "where would a --lines flag go in this repo?"
```

The first answer names `src/stats.js` and `src/cli.js` and respects the
"I/O out of core" rule. The second guesses. That gap is the context file
doing work.

### 1.4 — Sessions as a tree, not a stream (18 min)

Pi stores a session as a DAG, not a line. That changes what you can do after
a wrong turn.

1. In an interactive session, ask pi to add a `--lines` flag one way.
2. Ask it to add the same flag a different way.
3. `Escape Escape` opens `/tree`. Jump between the two branches and compare.
4. `/fork` from an earlier prompt to explore a third path without losing the
   first two.

A linear session forces "continue or start over." A tree lets you "revisit
and diverge" — the substrate for every recovery move in Segment 4.

> **Checkpoint 1:** you can name what `--verbose` loaded, pick the right run
> mode for a task, show one thing a context file changed, and navigate a
> session tree. You have not shaped pi yet — you have driven the stock
> harness on a real repo.

---

## Segment 2 — The extension surfaces: five primitives (0:55–2:00)

The design question for any workflow is *which primitive?* They are ordered
by cost. Reach for the cheapest that works.

### 2.1 — Prompt template: the cheapest (12 min)

A prompt template is a `.md` file whose name becomes a slash command; it
expands into a user message. Read `.pi/prompts/ship.md` and
`.pi/prompts/explain.md`, then run:

```
/explain skills
```

`explain.md` uses `$1`; `ship.md` uses `${@:-...}` with a default. Supported
syntax: `$1..$N`, `$@`, `${1:-default}`, `${@:N}`, `${@:N:L}`. If your
"recipe" is a text expansion, stop here — do not write code.

### 2.2 — Skill: loaded on demand (15 min)

Read `.pi/skills/node-project/SKILL.md`. Only its `description` sits in the
system prompt; the model loads the body via `read` when it decides the skill
is relevant. That is progressive disclosure — the skill pays context rent
only when used. A/B it:

```shell
pi --no-skills -p "add a lineCount function and a --lines flag, then ship it"
pi            -p "add a lineCount function and a --lines flag, then ship it"
```

Compare how disciplined the second run is about layout and tests. Force a
load with `/skill:node-project`. Prefer a skill over an extension when the
behavior is *instructions the model follows*, not code you must run.

### 2.3 — Extension: the product surface (25 min)

Extensions run in-process and can register tools, commands, event handlers,
UI, compaction, and providers. Read `.pi/extensions/example-project.ts` — one
file, three primitives:

- `project_stats` — a **tool** the model can call instead of shelling out.
- `/test` — a **command** for you, running `node --test` and showing the
  tail.
- a `tool_call` **hook** that gates writes outside `src/` and `test/`.

Exercise all three in an interactive session:

```
run project_stats
/test
```

Edit a color in `.pi/themes/text-stats.json`, run `/reload`, and watch the
theme change with no restart. Load a throwaway extension without installing
it:

```shell
pi -e ./scratch-ext.ts
```

Project-local extensions load only after `/trust`; global ones in
`~/.pi/agent/extensions/` load unconditionally — that asymmetry is how you'd
write your own trust-prompt extension.

### 2.4 — Which primitive? (13 min)

Put the decision in one sentence each:

- **Context file** when every turn needs it.
- **Prompt template** when it is a text expansion.
- **Skill** when it is instructions that should cost context only when
  relevant — and should work in Claude Code or Codex too.
- **Extension** when you need to *run code* in-process, gate a tool, or own
  UI.

> **Checkpoint 2:** you have run a prompt template, forced and A/B'd a skill,
> called a custom tool, hot-reloaded a theme, and can defend which primitive
> each of your own workflows belongs in. Nothing has *checked* the model's
> work yet — next you stop trusting it.

---

## Break (2:00–2:15)

---

## Segment 3 — Gates and verification (2:15–3:10)

This is the output lever: the harness stops believing the model.

### 3.1 — The tool allowlist is read-only mode (15 min)

Every tool — built-in, extension, custom — is addressable by name. There is
no `--read-only` flag, because that would bake in policy. Read-only is a
workflow: an allowlist.

```shell
pi --tools read,grep,find,ls -p "audit this repo for missing tests"
pi --exclude-tools bash -p "refactor cli.js without shelling out"
pi --no-builtin-tools -e ./.pi/extensions/example-project.ts   # only your tools
```

`--no-builtin-tools` keeps your custom tools and drops read/write/edit/bash;
`--no-tools` kills everything. This allowlist is the ceiling for the whole
session — the first and bluntest gate.

### 3.2 — The tool_call gate (20 min)

Re-read the `pi.on("tool_call", ...)` hook in `example-project.ts`. It fires
before every tool call and can return `{ block: true, reason }`. The model
requests; the hook decides. Prove it:

```shell
pi -p "add a build timestamp to package.json"
```

The gate blocks the write in non-interactive mode with a reason, because
`package.json` is outside `src/` and `test/`. In an interactive session the
same hook asks you to confirm. The permission lives in the file, not in a
polite request to the model.

### 3.3 — The verify loop (20 min)

`/ship` is a verify loop written as a prompt template. Run the real task
through it:

```
/ship add a lineCount function and a --lines flag
```

Step 1 runs `node --test`. That command is a **sensor** when it only prints,
and a **gate** when its exit code decides whether the change is allowed to
land. Now break the work on purpose — tell pi to add a test that asserts the
wrong count — and watch the loop refuse to call it done. The failure report
re-enters context, which is the setup for recovery.

> **Checkpoint 3:** you can construct exact per-session permissions with the
> allowlist, watch a `tool_call` hook refuse an out-of-scope write, and run a
> change through a verify loop that catches a planted failure. The harness now
> knows when the model is wrong.

---

## Segment 4 — Recovery, bounds, and the shortcut (3:10–4:05)

### 4.1 — Steering vs follow-up (12 min)

While the model works, pi splits the queue two ways:

- `Enter` queues a **steering** message, delivered after the current turn's
  tool calls — low latency, for correcting course mid-task.
- `Alt+Enter` queues a **follow-up**, delivered only after all work is done.
- `Escape` cancels and restores queued messages to the editor.

Different waits deserve different affordances. Try both against a
multi-step `/ship` run.

### 4.2 — Recover with the tree and compaction (18 min)

When a turn goes bad, you do not start over. `/fork` from the last good
prompt and take a different path; the wrong branch stays in the JSONL for
comparison. When context fills, compaction summarizes everything before a
cut point (`keepRecentTokens`, default 20k) and reloads as summary plus
recent messages; `/compact [instructions]` triggers it by hand. Switching
branches with `/tree` runs branch summarization so you don't get context
whiplash. Run a session long enough to trigger `/compact`, then keep working.

### 4.3 — The shortcut, and what it costs (15 min)

You can skip all of Segment 2 and run the bare core:

```shell
pi --no-extensions --no-skills --no-prompt-templates -p "add a --lines flag"
```

That is the honest shortcut: the model ⇄ tools loop with four built-in
tools, and nothing else. It often works on a task this small. What it does
*not* give you is your context files' discipline, the `node-project` skill,
the `/ship` verify loop, the `tool_call` gate, or a tree to recover in — the
levers. The vendor ships the engine; you own the input, the gates, and the
recovery you bolt on. The shortcut trades away exactly the reliability you
spent Segments 2 and 3 building.

### 4.4 — Bounds and stopping clean (10 min)

Pi has no in-process sandbox — the Security docs say so plainly. Isolation is
the OS's job (containers), and that is Segment 5. In-process, your bounds are
the allowlist (the ceiling), the `tool_call` gate (per-call refusal), and
`defaultProjectTrust` in non-interactive mode (`ask` is treated as `never`).
Run the broken task from 3.3 non-interactively and confirm it stops clean at
a gate instead of forcing the edit. An agent that stops clean beats one that
spins.

> **Checkpoint 4:** you can steer a run mid-task, recover from a bad turn by
> forking instead of restarting, compact a full context and continue, and
> state precisely what the one-line shortcut costs. That is a coding harness
> you shaped, not one you accepted.

---

## Segment 5 — Proof it generalizes: the SQL-analytics service (4:05–5:00)

Everything so far shaped pi to code. The claim now: the *same* surfaces
compose into a general, non-coding harness. The proof is a SQL-analytics
service — a non-engineer asks "how many accounts churned in June?" in plain
English and gets one sentence with the number behind it. No fork of pi, no
from-scratch harness.

### 5.1 — Strip the coding tools, replace the prompt (12 min)

Two moves turn the coding agent into a domain agent:

- `--no-builtin-tools` drops `read`/`write`/`edit`/`bash`. The agent has no
  filesystem and no shell.
- A replacement system prompt in `.pi/SYSTEM.md` (a context file, the same
  primitive as `AGENTS.md`) tells it it is a data analyst, not a coder.

The agent that has no way to touch source can only reach for the domain
tools you register next.

### 5.2 — Domain tools and the guard (18 min)

The service's `.pi/extensions/sql-analytics.ts` registers three tools —
`list_tables`, `describe_table`, `run_query` — plus a `save_finding` tool
and an `/ask` command. This is the same `registerTool` shape as
`project_stats`, and the same return contract: `{ content: [...], details:
{...} }`.

The `run_query` tool carries the gate you already know, aimed at SQL instead
of file paths: a `checkReadOnly` guard rejects anything that is not a single
`SELECT`/`WITH`, blocks multiple statements and forbidden keywords, caps
rows, and appends every accepted and rejected query to an audit log. A
rejected query returns `{ error: "rejected", reason }` — the same
block-with-a-reason pattern as the `tool_call` hook in Segment 3. Narrow
output, one domain over.

### 5.3 — Launch profile and the Docker belt (15 min)

`bin/pi-sql` is a launch profile: one command that runs pi in Docker with
the right flags and mounts one database file read-only. The write-protection
is three belts, outer to inner:

1. Docker mounts a single DB read-only and nothing else of the host;
   root filesystem read-only, non-root user.
2. `--no-builtin-tools` removes file and shell tools at the pi layer.
3. The extension opens the DB read-only and rejects any non-`SELECT`
   statement.

Network stays on, because the model API needs egress — so the guard, not
`--network none`, is what stops writes. That honesty about where isolation
comes from is the whole point of Segment 4.4.

### 5.4 — The service front door (10 min)

`deploy/` puts a URL in front of the same harness: `ttyd` for a WebSocket
terminal, `shell2http` for a one-shot REST endpoint, `nginx` for TLS, basic
auth, and routing. A REST call is a fresh session — good for dashboards and
Slack commands:

```shell
curl -u alice:pw --data-urlencode 'q=how many accounts churned in June 2026?' \
    https://analytics.example.com/api/ask
```

Same five primitives you used to code. Coding tools stripped, a system
prompt swapped, domain tools and a guard registered, a Docker belt around
it, a URL in front. The harness was never coding-specific — you just pointed
its surfaces at a different job.

> **Final checkpoint:** you can drive pi in four run modes, shape it with all
> five primitives, gate it with an allowlist and a `tool_call` hook, verify
> with a sensor-and-gate loop, recover in the session tree, and explain how
> the identical surfaces become a general service behind a URL. That is
> harness engineering with pi.

---

## Take-home

`take-home.md` — build your own domain harness end to end: strip the tools,
write a replacement system prompt, register a guarded tool, wrap it in a
container, and put a one-shot endpoint in front. Plus: a custom-compaction
extension, an RPC driver for pi from another process, and a shareable pi
package.
