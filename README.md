# Space Doodles

A drawing app for kids. It runs fully on the phone, works offline, and keeps drawings on the device (in IndexedDB storage).

There are two ways to run it, built from the same files:

- **Android app** (recommended): an APK of about 1 MB with everything inside it. It has no internet permission at all. See [android/README.md](android/README.md).
- **Web app**: served from GitHub Pages and installable from Chrome. Details below.

Undo has no step limit. Each step stores only the area it changed, compressed. The history is kept with the current picture, so undo still works after the app is closed and opened again. "New picture" is a step too, so undo brings the old picture back. As a safety net for phone storage, the oldest steps are dropped once the history passes about 200 MB.

New pictures start on a starry night by default. **New picture** offers other papers (black, night blue, purple, white, cream, sky blue, or any colour). The eraser and the black hole bring back the paper you picked, stars included.

## Built for old hardware

The app is tuned to stay smooth on slow phones, tablets and old PCs:

- The paper is drawn by the graphics chip. A copy kept in normal memory is used for fills, the black hole and saving, so pixels are rarely read back from the graphics chip.
- Undo steps and the auto-saved picture are compressed to PNG on a background thread (a Web Worker), not on the drawing thread.
- Previews (stamp, brush ring, black hole) sit on a small floating canvas that is only moved, never redrawn, while the finger moves.
- The crayon copies a few pre-drawn speckle pictures instead of scattering hundreds of dots per move.
- Menu thumbnails are cached and drawn a few per frame; the gallery shows small thumbnails instead of full-size pictures.
- Settings has a graphics detail level. On "Auto" the app times a bit of drawing once and picks Low, Medium or High.
- The hungry black hole runs on the graphics chip: the picture is uploaded once, then only the corners of its pieces move.
- Both black holes grow while you hold on, by the amount of ink they swallow. Bare paper does not count, and the next one starts small again.
- Blinking faces are drawn on a small canvas floating over the paper, one at a time, and only for the latest stamps.
- The paper resolution is capped (2 paper pixels per screen pixel, about 3.5 million pixels for the whole screen).

## Put the web version on your phone

The app has to be served over HTTPS once so Android can install it. Any static host works. Two easy options:

- **Cloudflare Pages:** Workers & Pages → Create → Pages → "Upload assets", then drop this folder in.
- **GitHub Pages:** push these files to a repo, then Settings → Pages → deploy from the main branch.

Then open the site in Chrome on the phone and tap **Install app** (in Settings: tap the Space Doodles logo) or Chrome's menu → **Add to Home screen**. After that it opens like a normal app, with no browser bar, and works with no internet.

## Files

- `index.html` – the app
- `stamps.js` – all stamps and faces, drawn in code (no images)
- `real.js` – the Realistic look: planets, moons and stars shaded pixel by pixel
- `maps/` – surface maps for the real planets and moons (see Credits)
- `devour.js` – the black hole's "Swallow" mode (WebGL, with a plain canvas fallback)
- `fly.js` – the Spray brush's animation: the can, the flight, the dust and the shake
- `spray.js` – the Spray brush: the order of the worlds, their sizes, and where the moons go
- `sounds.js` – all sound effects, made with Web Audio (no sound files, apart from the Chomper's optional private ones)
- `chomper.js` – the Chomper's puppet face, drawn in code (see below)
- `dev/lab.html` – test page for stamps and sounds (not part of the app; see below)
- `sw.js` – offline support (web version only)
- `fonts/` – the Baloo 2 font (SIL Open Font License), bundled so nothing loads from the internet
- `android/` – the Android app project; it copies the files above into the APK when it builds
- `manifest.webmanifest`, `icon-*.png` – app name and icons

## Notes

- Drawings stay on this device. Uninstalling the app or clearing Chrome's site data removes them, so use **Download picture** for keepers.
- To publish an update, bump `V` in `sw.js` so phones pick up the new files.
- Testing on your computer: run `python3 -m http.server` in this folder and open http://localhost:8000.

## Comets and asteroids

28 comets and 21 asteroids, plus Vesta, Ceres, Pallas and Hygiea, which are also with the planets. They are coloured by what they are made of.

Comets look the way they would at their closest to the Sun:

- **blue, straight tail:** gas, mostly charged carbon monoxide (strongest in PanSTARRS R2)
- **yellow-orange, thin tail:** sodium, for comets that come very close to the Sun (Ikeya-Seki, ATLAS G3, McNaught, NEOWISE)
- **white, golden or reddish, curved tail:** dust in sunlight; stripes where they were really seen (McNaught, West)
- Tails point a random way on stamps. From the Spray brush they stream out behind the way your finger moves, or away from your finger while you hold still. Faces always stay upright.
- **green glow around the head:** carbon gas (C2). It breaks up in sunlight before it can reach the tail, so green tails do not exist. Comets that are low on carbon hardly glow green (Giacobini-Zinner, Tsuchinshan-ATLAS)

Asteroids: nearly black = rich in carbon (Mathilde, Ryugu; Bennu and Phaethon are a bit blue), tan and golden = stony (Eros, Itokawa, Ida), grey with a shine = metal-rich (Psyche, Kleopatra), nearly white = Steins, dark red = far from the Sun (Hektor, Arrokoth). Their shapes follow spacecraft pictures and radar.

Colours are stronger and lighter than in real life, because real comet nuclei are as dark as coal. Where nobody has measured a colour, it is a best guess from similar comets and asteroids: the strength of most tails, the lumps inside comets no spacecraft has visited, and everything about Bernardinelli-Bernstein, which only gets closest to the Sun in 2031.

Saturn's rings have their real proportions, gaps included. Jupiter and Neptune have their faint rings too: Jupiter's is reddish dust, Neptune's outer one has a few brighter clumps. They are drawn see-through, but still much easier to see than the real ones.

## The Spray brush

Draw with it and worlds pour out: the Sun, the planets, dwarf planets, comets and asteroids, then exoplanets and stars, nearest to the Sun first (comets count from their closest point to the Sun) or mixed up. "Comets & asteroids" sprays only those, shuffled, in all sizes and without faces. A little spray can shoots each world onto the paper, where it lands with a puff of dust and a small shake ("Spray shoots and shakes" in Settings turns that off). Moons come out small, around their own planet. It keeps going while you hold still, and the next stroke carries on where the last one stopped; a new picture (or tapping "In order") starts again at the Sun. The Speed slider goes from two or three worlds a second at most, even when the finger races, to a flood. Pick a face for all of them, or a different one on each. It hisses softly like a spray can; next to it you can swap that for a raspberry (its pitch follows how fast you draw) or no sound at all.

The raspberry is made up, or recorded: `node dev/raspberry.mjs recording.wav` cuts a recording of one long raspberry into a start, a slow and uneven loop, and three ends (the longer you hold, the longer the end) in `private/` (never in git, see The Chomper).

Worlds are drawn a few per frame, so slow devices keep up.

## The Chomper

Hold and drag it: a puppet face with a hinged jaw bites the drawing away and laughs like an evil robot. By default the face is a cartoon boy drawn in `chomper.js`.

The Android app can use a photo instead. Put two pictures, both 520 x 740 with a clear background, in `private/`: `face-top.webp` (the head, down to the upper teeth) and `face-jaw.webp` (the jaw, in its place on the same frame). It can use a recorded voice for the bites too: `chomp-1.ogg` to `chomp-6.ogg` in the same folder, each at most about 0.28 seconds long, and laughs, `laugh-1.ogg` (a whole one, about a second) and `villain-wah.ogg` with `villain-ha.ogg` (single syllables the app builds a new robot villain laugh from each time). They are picked at random. With recorded laughs the made-up robot laugh is off unless it is turned on in Settings. A name in `name.txt` is used for the labels in Settings, where photo and cartoon can be switched too. The build copies all of these into the APK, and they also work when testing on localhost. `private/` is in `.gitignore`: this repo and its website are public, so family photos and voices stay out of both. An APK with them in it is private too, so don't attach it to a public release.

## Credits

- Maps of Mercury, Venus, Earth, the Moon, Mars, Jupiter, Saturn and Neptune: [Solar System Scope](https://www.solarsystemscope.com/textures/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Scaled down and recompressed.
- Maps of the other moons and small worlds: NASA / JPL / USGS Astrogeology, public domain. Scaled down, with unmapped areas filled in.
- Font: Baloo 2, SIL Open Font License.

## Testing stamps and sounds

`dev/lab.html` is a test page for working on stamps and sounds. It loads the real `stamps.js` and `sounds.js`, and it is not part of the app (the Android build and the offline cache leave it out).

- **Stamps:** every stamp in any face and art style, on any paper. One stamp at all sizes, styles and faces, plus how it looks in the menu. Stamps that throw an error, draw nothing, or reach the edge of the area they may cover are flagged (those get cut off in previews and art styles, and undo can leave bits behind).
- **Sounds:** play every sound, hold the eraser and black hole sounds, and a sketchpad that turns sliders into code in the same shape as `sounds.js`, ready to paste.

Serve the repo folder over http so the page reloads by itself when you save `stamps.js` or `sounds.js`: open it with VS Code's Live Preview, or run `python3 -m http.server 8000` in the repo folder and open http://localhost:8000/dev/lab.html. Opened straight from disk it works too, but you press F5 after saving.
