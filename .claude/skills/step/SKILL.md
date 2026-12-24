---
name: step
description: Run one build step from prompts/. Usage - /step 03, /step setpieces, or /step map 2
disable-model-invocation: true
argument-hint: <step> [parameters]
---
Arguments: $ARGUMENTS

1. The first argument is the start of a file name in `prompts/`. Find that one file and read only it. The remaining arguments are its parameters.
2. Read `docs/STATUS.md`. If the steps listed under "Needs" are not done, say so and stop.
3. Do the step, following `CLAUDE.md`. Its "Done when" list is the finish line.
4. Verify each "Done when" item. Say plainly which ones only the user can judge by playing.
5. Update `docs/STATUS.md`, including the next step, and commit with the message `step <name>: <summary>`.
