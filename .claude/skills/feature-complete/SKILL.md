---
name: feature-complete
description: Definition of done for Scribble Space (the space-draw repo). Use when a feature is about to be called finished, before a release, or when asked whether something is complete or what is still missing.
---
# Is it finished?

Go through the list for the feature at hand. Answer each line with "yes, seen in …", "no" or "does not apply, because …". Report the open ones to the user. Do not call something finished while a line is unanswered.

**The request**
- Reread the user's own words, sentence by sentence. Is each part there? Name what was done differently, and why.

**Every tool or stamp**
- One undo step for one action, exact both ways, also after closing and reopening the app
- Works with everything it meets: every style, every paper color, turned stamps, giant sizes, overlapping stamps, colored-in coloring pages
- Tablet lying and standing, phone upright and on its side, small phone. New buttons fit without shrinking the others below 36 px
- Finger, pen and mouse. A second finger or a resting palm does nothing bad
- Interrupted in the middle (app switched, screen off, tool changed while dragging): nothing is lost or stuck
- Empty case: what does a child see when there is nothing to move, fill or save?

**For children**
- Understandable from the picture alone, no reading needed
- Every tap does something visible at once
- Nothing can be lost by accident, and no step needs a second thought
- No sharp sounds, no flashing; calm with "reduce motion" turned on
- No links out, no ads, no tracking, nothing sent anywhere

**Speed**
- No step over 50 ms on a slow tablet while a finger is down. No reading back from the big paper canvas (`getImageData` on `paper`), use `base`
- Less work at graphics level Low

**Delivery**
- New files in `sw.js` and `build.gradle.kts`, cache version raised, `versionCode` raised for a release
- README: the feature, its settings, and credits with licences for new pictures
- `node dev/check/run.mjs` passes, and a new check protects the new feature
- `node dev/check/run.mjs --due --release`: the user has answered these
- The private folder is not in git, and no APK that contains it is published
