---
description: End-to-end ship a change (test, then summarize)
argument-hint: "[change-description]"
---
You are about to ship a change: ${@:-the current working-tree diff}.

Do the following, in order, without asking me between steps:

1. Run `node --test`. If anything fails, fix the code. Do not weaken an
   assertion to make a test pass.
2. Confirm the change touches only `src/` and `test/`. If it touched
   anything else, stop and tell me what and why.
3. Summarize the final diff in five bullets or fewer: what changed, why,
   and any follow-ups.
