# Scribble Space

A drawing app for kids. It runs fully on the phone, works offline, and keeps drawings on the device (in IndexedDB storage).

There are two ways to run it, built from the same files:

- **Android app** (recommended): an APK of about 7 MB with everything inside it. It has no internet permission at all. See [android/README.md](android/README.md).
- **Web app**: served from GitHub Pages and installable from Chrome. Details below.

Undo has no step limit. Each step stores only the area it changed, compressed. The history is kept with the current picture, so undo still works after the app is closed and opened again. "New picture" is a step too, so undo brings the old picture back. As a safety net for phone storage, the oldest steps are dropped once the history passes about 200 MB.

New pictures start on a starry night by default. **New picture** offers other papers (black, night blue, purple, white, cream, sky blue, or any colour). The eraser and the black hole bring back the paper you picked, stars included.

**Move** also picks several stamps at once: pull a box around them, or draw a loop with **Lasso**. Dots at the corners change the size, bars at the sides stretch (pull) or lean (slide along), and the knob turns. On a touch screen two fingers do it too. **Fill** has a second way, **Tint**, that gives a whole stamp or stroke another color and keeps its light and shade.

Realistic planets and moons turn slowly, and realistic stars flicker, get spots and throw flares. The picture itself stays still, so saving, undo and coloring pages are not affected. Settings has a switch for each; they start switched off on Low graphics or when the device asks for less motion.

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
- Turning planets and living stars are drawn on small canvases floating over the paper, at most 15 times a second, only while nobody is drawing on them. How many depends on the graphics level.
- Blinking faces are drawn on a small canvas floating over the paper, one at a time, and only for the latest stamps.
- The paper resolution is capped (2 paper pixels per screen pixel, about 3.5 million pixels for the whole screen).

## Put the web version on your phone

The app has to be served over HTTPS once so Android can install it. Any static host works. Two easy options:

- **Cloudflare Pages:** Workers & Pages → Create → Pages → "Upload assets", then drop this folder in.
- **GitHub Pages:** push these files to a repo, then Settings → Pages → deploy from the main branch.

Then open the site in Chrome on the phone and tap **Install app** (in Settings: tap the Scribble Space logo) or Chrome's menu → **Add to Home screen**. After that it opens like a normal app, with no browser bar, and works with no internet.

## Files

- `index.html` – the app
- `stamps.js` – most stamps and all faces, drawn in code, and the art styles
- `space.js` – real things in space: rockets, spacecraft, galaxies, black holes, nebulae (cartoon in code, realistic from `space/`)
- `shapes.js` – simple shapes and everyday things
- `photos.js` – the realistic pictures of animals, balls, shapes and things (from `photos/`)
- `coloring.js` – finds the lines for coloring pages, for single stamps and for whole drawings
- `movers.js` – picks a stamp up again: what belongs to it, what lies under it and on it, and the line around it
- `select.js` – several stamps at once: what a box or loop catches, the frame with its handles, and the matrix math of resizing, stretching, leaning and turning
- `tint.js` – another color for a whole stamp or stroke, with its light and dark kept
- `alive.js` – realistic worlds that turn and stars that flicker and flare, on canvases floating over the picture
- `real.js` – the Realistic look: planets, moons and stars shaded pixel by pixel
- `space/` – see-through pictures for the realistic rockets, spacecraft, galaxies and nebulae (see Credits)
- `photos/` – see-through pictures for the realistic animals, balls, shapes and things (see Credits)
- `maps/` – surface maps for the real planets and moons (see Credits)
- `devour.js` – the black hole's "Swallow" mode (WebGL, with a plain canvas fallback)
- `fly.js` – the Spray brush's animation: the can, the flight, the dust and the shake
- `spray.js` – the Spray brush: the order of the worlds, their sizes, and where the moons go
- `sounds.js` – all sound effects, made with Web Audio (no sound files, apart from the Chomper's optional private ones)
- `chomper.js` – the Chomper's puppet face, drawn in code (see below)
- `dev/check/` – automatic checks, see [dev/CHECKS.md](dev/CHECKS.md)
- `.claude/skills/` – instructions for Claude Code: regression testing, what counts as finished, and a quiz about building apps like this
- `dev/lab.html` – test page for stamps and sounds (not part of the app; see below)
- `sw.js` – offline support (web version only)
- `fonts/` – the Baloo 2 font (SIL Open Font License), bundled so nothing loads from the internet
- `android/` – the Android app project; it copies the files above into the APK when it builds
- `manifest.webmanifest`, `icon-*.png` – app name and icons

## Notes

- Drawings stay on this device. Uninstalling the app or clearing Chrome's site data removes them, so use **Download picture** for keepers.
- To publish an update, bump `V` in `sw.js` so phones pick up the new files.
- Checking everything: `node dev/check/run.mjs`.
- Testing on your computer: run `python3 -m http.server` in this folder and open http://localhost:8000.

## Stamp groups

The first row has Space, Shapes, Things, Animals, Balls, Monsters and Parts. Space opens into its own groups right behind it: planets, moons, stars, comets, asteroids, galaxies and black holes, nebulae, rockets, and satellites and spaceships. Tap Space again to fold them away. `GROUPS` and `CATS` in `stamps.js` say what sits where.

Everything in Space has a Realistic style. The rockets there have their real proportions, so some are very thin; the cartoon ones are chubbier. Colours of galaxies and nebulae are those of the published pictures: some show light that eyes cannot see.

In Planets, dwarf planets (and what nearly is one) sit on a greyer blue and planets of other stars on a purple one. In Moons, the buttons take on a little of the color of the world the moon goes around.

Animals, balls, shapes and things have a Realistic style too (`photos.js`). Monsters, heads and face parts do not.

**Faces:** stamps start with no face, except animals and monsters, which start with one that suits them (`dflt` in `stamps.js`). A face picked for animals or monsters stays with that group; everything else shares one choice. Realistic animals start without a drawn face. Pick one and it lands on the animal's own eyes and mouth (`HEAD` in `photos.js` says where they are). An animal seen from the side gets its second eye floating beside its head, the way a cubist would paint it.

**Breeds:** a realistic animal has 4 to 9 pictures (`MORE` in `photos.js`, files like `photos/cat-2.webp`). Each stamp lands the next one: Bengal, tortoiseshell, a black cat, an orange tabby and so on. The dial (or the small preview) shows which is up. Tap the stamp or Realistic once more to skip ahead. The button keeps its picture.

**Placing:** a stamp lands where you let go, so press, slide and look before you release. The dial next to the size sliders turns the stamps placed from then on.

**Move and Turn:** two tools of their own, so drawing and stamping never touch what is there. With Move, a thin light blue dashed line, slowly fading in and out, shows every stamp that can be picked up: drag it to a new place. With Turn, each one gets a ring like that: drag around it. The stamp under the pointer gets bright yellow dashes that run around it, the picked one pink ones. With either tool a tap picks a stamp, and the panel then changes its size, face, style and angle. What was painted on a stamp moves along. Each change is one undo step, and stamps stay movable after closing the app (the latest 12, 24 or 40, by graphics level). A stamp that is mostly erased or painted over is only paint from then on.

## Coloring pages

**Save** shows the drawing and, next to it, the same drawing as a page to color in, each with its own buttons. On small screens there is one picture and a switch. It is only black and white, and every stamp has a clear outline of its own: the undo history knows which stamp each pixel belongs to. Bright colors become white, black things stay black, and lines, eyes and digits that are already there are kept as they are. New lines come only where two colors meet without one, and around things that have no outline.

Photos are drawn with a pen: `pen()` in `coloring.js` is the published method "Coherent Line Drawing" (Kang, Lee and Chui, 2007). A spot is a line where it is darker than what surrounds it, and lines follow the direction of the fur. It works at the size of the stamp and not of its pixels, which keeps it simple: wide stripes become two lines with room to color, thin ones a single stroke, and crumbs go. The idea to work that small came from trying the learned model of "Informative Drawings" (Chan, Durand and Isola, 2022), which is much better on a small picture than on a big one; merging small islands is what open paint-by-number generators do. Neither one's code or model is in the app.

Starry paper becomes white with small black stars. The coloring page is saved as a copy, so the drawing stays as it was. **Color it** puts the lines on the paper instead and picks the Fill tool (one undo step). 

**Print** works once the page is ready. A voice says that it will print on real paper and asks if you are sure; the big Cancel button leads back to the drawing the whole time, and "Yes, print!" only comes when the voice has finished (with the sound off: after the same time). Then the browser or Android shows its own print window. The app does not listen to the microphone. Only the part with the drawing on it is printed, turned and enlarged to fill a Letter page as well as its shape allows.

An Android app built with a file `private/printer.txt` (one printer address per line, for example `192.168.1.20`) sends the page straight to that printer instead, black and white on Letter paper, with at least 45 seconds between two pages. Any AirPrint or Mopria printer should do. Only such a copy has the internet permission, because Android needs it for the home network too, so don't hand it out: `./gradlew assembleRelease -Pprinter=none` builds the normal one.

The Coloring page style of the stamps is made another way, from the flat version of the stamp, and only has lines. They are thin pencil strokes, not pixels: `coloring.js` wears every line down to its middle, follows it from end to end and draws it as a smooth curve. A stamp is looked at once and the same strokes are used at every size, so the button shows what will land on the paper. Every area of one color gets a closed border, so Fill stays inside it.

Eraser, black hole and Chomper share one button, **Erasers**, which remembers the last one used.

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
- Realistic spacecraft, Saturn V, Space Shuttle and Juno I (`space/`): rendered from [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources), free of copyright. SLS, Falcon 9, Starship, Soyuz, Ariane 5 and the flying saucer were modelled for this app (the rockets from their published sizes).
- Galaxies, nebulae and black holes (`space/`), all cut out of their background, scaled down and partly brightened:
  - Public domain: Milky Way (artist's view, NASA / JPL-Caltech / R. Hurt), Whirlpool, Sombrero, NGC 1300, Hoag's Object, Pillars of Creation (NASA, ESA, Hubble Heritage Team), Crab (NASA, ESA, J. Hester, A. Loll), Orion (NASA, ESA, M. Robberto), Cat's Eye (NASA, J. P. Harrington, K. J. Borkowski), Butterfly (NASA, ESA, Hubble SM4 ERO Team), Helix (NASA / STScI, PIA18164), Ring (NASA, Webb), black hole with glowing disk (simulation, NASA's Scientific Visualization Studio)
  - [Andromeda Galaxy](https://commons.wikimedia.org/wiki/File:Andromeda_Galaxy_(with_h-alpha).jpg): Adam Evans, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
  - Pinwheel (ESA & NASA, STScI-PRC2006-10a) and Horsehead (NASA / ESA / Hubble Heritage Team): [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
  - M87* and Sagittarius A*: Event Horizon Telescope Collaboration, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- Animals and plants (`photos/`), all CC0, public domain or CC BY, cut out of their background:
  - **The full table of photographers, licences and links is in [CREDITS.md](CREDITS.md).** Three pictures (`dog-4`, `panda-5`, `lion`) have hidden body parts filled in by AI. These are the ones not in the table:
  - [iNaturalist](https://www.inaturalist.org) observations (CC0): cat 24766035, bunny 147698249, penguin 161220293, clownfish 344338622, pumpkin 289068724, oak tree 290855825
  - Wikimedia Commons: red-eyed tree frog (Carey James Balboa), sunflower (George Chernilevsky)
  - US government: grizzly bear (National Park Service), owl (US Fish and Wildlife Service), piglet (USDA)
  - rawpixel (CC0): puppy, mouse, monkey. StockSnap (CC0): panda
- Balls, wooden blocks, rainbow, house, boat, crown, present and the other things in `photos/`: 3D models made for this app.
- NASA, ESA and the agencies above do not endorse this app.
- Font: Baloo 2, SIL Open Font License.

## Testing stamps and sounds

`dev/lab.html` is a test page for working on stamps and sounds. It loads the real `stamps.js`, `shapes.js`, `space.js`, `photos.js`, `coloring.js` and `sounds.js`, and it is not part of the app (the Android build and the offline cache leave it out).

- **Stamps:** every stamp in any face and art style, on any paper. One stamp at all sizes, styles and faces, plus how it looks in the menu. Stamps that throw an error, draw nothing, or reach the edge of the area they may cover are flagged (those get cut off in previews and art styles, and undo can leave bits behind).
- **Sounds:** play every sound, hold the eraser and black hole sounds, and a sketchpad that turns sliders into code in the same shape as `sounds.js`, ready to paste.

Serve the repo folder over http so the page reloads by itself when you save `stamps.js` or `sounds.js`: open it with VS Code's Live Preview, or run `python3 -m http.server 8000` in the repo folder and open http://localhost:8000/dev/lab.html. Opened straight from disk it works too, but you press F5 after saving.
