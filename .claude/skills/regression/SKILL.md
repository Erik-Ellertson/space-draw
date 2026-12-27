---
name: regression
description: Regression testing for Scribble Space (the space-draw repo). Use after any change to the app, before a commit, push or APK build, when a bug is reported, or when asked to test, check or verify the drawing app.
---
# Regression testing

`node dev/check/run.mjs` in the repo root checks the whole app in about half a minute. It starts its own web server and a hidden Chrome, and needs no packages.

| Command | What for |
|---|---|
| `node dev/check/run.mjs` | everything |
| `… --quick` | what matters after every change |
| `… move layout` | only these checks |
| `… --list` | what each check protects |
| `… --due` | what a person still has to look at (`--release`: also the checks before a release) |
| `… --ok touch look` | a person did these |
| `… --later ear 3` | ask again in 3 days |

It also runs by itself: before every `git push` (`dev/hooks/pre-push`, turned on with `git config core.hooksPath dev/hooks`), and when Claude Code ends an answer after app files changed, if the hook from `dev/CHECKS.md` is set up.

## After a change
1. Run the checks. All must pass; report failures with their text, never "mostly passes".
2. A failure is either a bug in the app or a mistake in the check. Look at the screen before deciding (`p.shot('name')` in a check saves a picture to `dev/check/out/`). Never loosen a limit just to get a pass. If a limit really has to change, say so and why.
3. Look at the changed thing yourself in a screenshot, on a wide and on a narrow screen. The checks do not see "ugly".
4. Ask the user what `--due` lists, with AskUserQuestion, one question for each. Record the answers with `--ok` or `--later`. Only a person's own answer counts as `--ok`.

## A bug was reported
Write a check that fails because of the bug, then fix the bug, then see the check pass. Put it into the check it fits in `dev/check/checks.mjs`, or add a new one there with `name`, `what` it protects and `files` it depends on.

A new check must be able to fail: break a throwaway copy of the app on purpose and see that it notices.

## Traps in testing this app
- Stamps get a random look and faces blink. `page()` fixes `Math.random` unless `steady:false`.
- The paper is wider in some tools than in others: use `p.box()`, `p.colors()` and `p.drag()`, not fixed screen positions.
- Look at the picture (`p.sum()`), not at the app's variables: most of them cannot be reached from outside.
- The graphics chip and the processor round soft edges differently. Allow small differences there, but none for undo and redo.
