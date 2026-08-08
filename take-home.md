# Take-home — build your own domain harness

The workshop drove pi to code, then showed the same surfaces becoming a
SQL-analytics service. Now build a general harness of your own, end to end.
Pick any read-only domain you have data for — a CSV of expenses, a log
directory, a local JSON API. The shape is identical to the SQL service; only
the tools change.

## 1. Strip the tools and replace the prompt

Start from the bare core and take away the coding surface:

```shell
pi --no-builtin-tools -e ./my-domain.ts -p "answer: <a real question>"
```

Write a replacement system prompt at `.pi/SYSTEM.md` (the same primitive as
`AGENTS.md`) that says what the agent *is* — an analyst, a librarian, a
support triager — and what it must never do. The agent with no file or shell
tools can only reach for the domain tools you give it next.

## 2. Register one guarded tool

In `my-domain.ts`, `registerTool` one capability over your data. Match the
contract from the workshop's extension: TypeBox `parameters`, an `execute`
that returns `{ content: [...], details: {...} }`. Then add the gate you
already know:

- Validate the input before you act. Reject anything out of band and return
  `{ error: "rejected", reason }` — do not throw.
- Cap the output size so one call cannot flood the context.
- Append every accepted and rejected call to an audit log with a timestamp.

If your domain is SQL, the guard is "single `SELECT`/`WITH`, no other
statements, no forbidden keywords." If it is files, the guard is a path
allowlist. The pattern is the same: narrow output at the tool boundary.

## 3. Add a kickoff command and a playbook skill

Register an `/ask` command (or `/triage`, `/lookup`) whose handler sends a
templated user message, so a non-expert never has to phrase the task. Write
one skill, `SKILL.md`, that documents the answer loop — call the schema tool
first, then query, then save the finding. The description sits in the system
prompt; the body loads on demand.

## 4. Put a belt around it

Pi has no in-process sandbox, so isolation is the OS's job. Wrap the launch
in Docker:

- Mount only the data the tool needs, read-only. Root filesystem read-only,
  non-root user.
- Keep `--no-builtin-tools` at the pi layer as a second belt.
- Keep the tool's own guard as the third. Do not remove any of the three.

Write a launch profile — a `bin/` script — that runs the container with the
right flags so the whole thing is one command.

## 5. Put a URL in front

Expose the harness two ways and notice the difference:

- One-shot REST (`shell2http` or a small adapter): a fresh session per call,
  for dashboards and Slack commands.
- A WebSocket terminal (`ttyd`): a live back-and-forth in one context, for
  follow-up questions.

Front both with a reverse proxy for TLS and auth. A REST call is now a full
model round-trip plus a container start — set long timeouts and say so.

## Stretch goals

- **Custom compaction.** Implement the `compaction` hook in an extension to
  drop tool outputs from summaries, or to maintain a running inventory file.
  Compare context growth against the default.
- **Drive pi over RPC.** Write a small process that speaks `--mode rpc` to
  pi. Frame strictly on LF — do not use Node's `readline`. Feed it a queue of
  questions and collect the answers.
- **Ship it as a pi package.** A directory with the same layout as
  `~/.pi/agent/`, a `package.json` with a `pi` key and a `pi-package`
  keyword. Publish to npm or git. The thing you developed is the thing you
  ship — no build step, no manifest translation.
- **Tighten the harness.** Add a diff-scope gate that asserts the change set
  is a subset of an allowed set, a per-session cost cap, and a hard kill
  switch on tool-call count. Each is one more bound; none of them is the
  model behaving.
