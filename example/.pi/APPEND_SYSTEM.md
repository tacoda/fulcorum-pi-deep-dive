# Project system prompt (appended)

Appended to pi's default system prompt inside `text-stats`.

- This is a dependency-free Node CLI. Do not add npm dependencies without
  saying why first.
- Pure logic in `src/stats.js`; parsing and I/O in `src/cli.js`.
- Tests run with `node --test`. Do not weaken an assertion to make a test
  pass — fix the code.
- The user is learning pi. When you pick where a change lives, name the
  harness primitive and why in one sentence.
