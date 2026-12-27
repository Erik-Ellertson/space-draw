# Checks

`node dev/check/run.mjs` tests the whole app in about half a minute, on seven screen sizes, with its own hidden Chrome. Needs Node 22 or newer and Chrome (set `CHROME` if it is not found), nothing else.

- `dev/check/checks.mjs`: what is checked. `dev/check/lib.mjs`: web server, Chrome and a page to click in.
- `dev/check/human.json`: what a machine cannot judge (touch, looks, sounds, wording, a real device, a real child), and which files each depends on. A question comes back only when its files changed.
- `dev/check/state.json` (not in git): what passed and what a person approved, for exactly which version of the files.

## Let it run by itself

**Before every push**, once per copy of the repo: `git config core.hooksPath dev/hooks`. A failed check stops the push. `git push --no-verify` skips it.

**In Claude Code**, in `~/.claude/settings.json` (or `.claude/settings.local.json` of this project):

```json
{"hooks":{"Stop":[{"hooks":[{"type":"command","command":"node \"$HOME/Projects/space-draw/dev/check/run.mjs\" --hook","timeout":180}]}]}}
```

When Claude ends an answer and app files changed, the quick checks run. A failure goes back to Claude to fix. When all pass, Claude asks the questions that need a person. Nothing happens in sessions that have nothing to do with this project.

## Skills for Claude Code

In `.claude/skills/`: `regression` (testing after a change), `feature-complete` (what "finished" means here) and `quiz` (48 questions on cross-platform apps, drawing programs for children, rendering, UX and testing: `/quiz`, `/quiz rendering 10`).
