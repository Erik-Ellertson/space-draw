# Changelog

What changed in each version, newest first. Categories: Added, Changed, Fixed, Removed, Security, Internal (nothing you notice in the app).
Notes for 1.13 and the first versions are on the [releases page](https://github.com/Erik-Ellertson/space-draw/releases).

## [1.16] - 2026-12-31

### Added
- Settings shows the version, under About at the bottom.

### Changed
- Turning planets and living stars start right after the stamp lands, slowly at first, instead of standing still for two seconds and then jumping in.
- They move twice as smoothly, and big ones stay sharp on High graphics.
- A planet with a star's glow or a gas cloud across it keeps still. Lines and solid stamps on a planet still let it turn.

### Fixed
- Planets behind a glow or a gas cloud looked torn, half turning and half standing still.
- Living stars left thin threads and a jagged bright edge where their painted eruption had been.
- Planets stopped turning for good after looking through other stamps, for example the moons.
- A planet that was drawn on came back turned to another side.

### Internal
- The check `files` compares the version in the app, the Android build and this file. The check `alive` covers the glow, the quick start and the planet that stopped.

## [1.15] - 2026-12-30

### Added
- Move picks several stamps at once: pull a box around them, or draw a loop with Lasso. A tap adds a stamp to the loop or takes it away again.
- Picked stamps can be resized, stretched, leaned and turned together, with handles or with two fingers. Undo takes it all back in one step.
- Fill has a second way, Tint: another color for a whole stamp, stroke or filled area. Light, shade, outlines and faces stay.
- Realistic planets and moons turn slowly.
- Realistic stars flicker, get spots and throw flares.
- Two switches in Settings for turning planets and living stars. They start switched off on Low graphics and when the device asks for less motion.

### Changed
- Coloring page: a night sky made with Fill stays white instead of becoming one big black area.
- Coloring page: stars, planets and moons get clean outlines, also where they overlap, and their busy texture is left out.
- The Size slider, which did nothing for Fill, is no longer shown there.

### Fixed
- Coloring page: eyes and teeth keep their shape on any background, and no line crosses a face.
- Coloring page: the dark sea of a blue planet no longer turns into black scribbles.

### Internal
- Every undo step remembers which stamp it put down, so the coloring page does not have to guess.
- New files `select.js`, `tint.js` and `alive.js`.
- New checks `nightsky`, `ovals`, `several`, `tint` and `alive`.

## [1.14] - 2026-12-29

### Added
- Hundreds of stamps on one picture can be moved and turned, also on slower tablets. Only the memory they take counts now (28, 48 or 80 MB by graphics level).

### Changed
- What the app remembers about each stamp is packed without any loss, about six times smaller.
- Move and Turn open quickly on a full picture: the lines around the stamps are prepared ahead of time.
- Saving in the background writes only the stamps that changed. Stamps saved by 1.13 are taken over.

### Fixed
- On devices with Low graphics, a full-size Sun could never be moved or turned.
- On devices with Low graphics, planets could no longer be moved or turned after twelve newer stamps.

### Removed
- The fixed limit of 12, 24 or 40 movable stamps.

### Internal
- New check `many`: a full-size Sun and 60 stamps stay movable, also after a restart and after an update from 1.13.

[1.15]: https://github.com/Erik-Ellertson/space-draw/compare/v1.14...v1.15
[1.14]: https://github.com/Erik-Ellertson/space-draw/compare/v1.13...v1.14
