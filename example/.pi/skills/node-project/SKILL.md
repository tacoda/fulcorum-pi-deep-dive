---
name: node-project
description: Use when the user asks to run, test, or add a feature or flag to the text-stats Node CLI. Documents the exact commands and the src-layout conventions.
---

# node-project

Guides the agent through routine tasks in this Node project. The body
below is loaded on demand — it only costs context when the model decides
it is relevant, or when you force it with `/skill:node-project`.

## When to use

- User says "run the tests", "add a flag", "add a counter".
- User wants a new function and is unsure where it goes.

## Commands

```shell
node --test                         # run the test suite
node src/cli.js README.md           # smoke-test the CLI on a file
node src/cli.js README.md --words   # single counter
```

## Layout rules

- Pure functions go in `src/stats.js`. They take a string, return a
  number. No file reads, no `process.argv`, no printing.
- Argument parsing and I/O go in `src/cli.js`.
- Every new public function in `stats.js` gets a test in
  `test/stats.test.js`.
- A new CLI flag reads its counter from `stats.js`; it does not compute
  inline.

## After making changes

Run in this order, and fix before returning to the user:

1. `node --test`
2. `node src/cli.js README.md` (confirm it still prints)
