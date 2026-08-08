# AGENTS.md

Instructions for coding agents working in `text-stats`. Pi loads this as
repo context (see the pi guide's "context files"). Keep it short — every
line here is paid for on every turn.

## Project

A tiny Node CLI that counts words and characters in a file. No runtime
dependencies. Node 18+ (uses the built-in `node --test` runner and ES
modules).

## Commands

| Task        | Command             |
| ----------- | ------------------- |
| Run tests   | `node --test`       |
| Run the CLI | `node src/cli.js <file> [--words] [--chars]` |

## Conventions

- Pure logic lives in `src/stats.js`. I/O and argument parsing live in
  `src/cli.js`. Keep I/O out of `stats.js`.
- Tests mirror the module: `test/<module>.test.js`.
- Every new public function gets at least one test.
- Prefer editing existing files over creating new ones.

## When helping the user

The user is driving this repo to learn pi. When you make a design choice,
say one sentence about the harness reasoning — why a change belongs in a
skill vs an extension vs a prompt template.
