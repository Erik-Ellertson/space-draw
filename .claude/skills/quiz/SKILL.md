---
name: quiz
description: Drills the user on designing and building apps like this one - cross-platform apps, children's drawing programs, rendering and performance, UX, testing. Use when the user asks to be quizzed, drilled, tested or trained on these topics.
argument-hint: "[topic] [number of questions]"
---
# Quiz

Questions and answers are in [questions.md](questions.md). Progress is in `progress.json` next to it (not in git): `{"C3":{"box":2,"due":"2027-01-04"}}`.

1. Read both files. Topic and number come from the arguments. Without them: 5 questions, mixed.
2. Pick questions that are due (no entry, or `due` is today or earlier). Lowest box first, then new ones. Mix the topics.
3. Ask ONE question at a time and wait for the answer. Never show the answer, or a hint about it, with the question. Ask openly in plain text ("What happens when …?"), because recalling teaches more than recognizing. Use AskUserQuestion with plausible choices for about one in four, or whenever the user would rather tap than type.
4. Judge the answer by its idea, not its wording. Say right, partly right or wrong in the first word. Then two or three sentences: the missing piece, and where it happened in this app. If the user argues, check the claim. They may be right, and then the question file gets corrected.
5. Wrong or partly right: ask the same thing again later in the round, as a new situation.
6. Boxes: right moves up one (1 to 5), wrong goes back to 1. Next time due after 1, 3, 7, 21, 60 days. Write `progress.json` after each answer, so nothing is lost when the user stops early.
7. At the end: the score, the weakest topic, and one thing to look at in the code (`file:line`).

Do not soften a wrong answer, and do not praise a right one at length. When all questions sit in box 4 or 5, write new ones from recent changes in the git log and add them to `questions.md`. Facts about browsers and Android change: if an answer depends on a version, check it before insisting.
