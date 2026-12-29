# Changelog

What changed in each version, newest first. Categories: Added, Changed, Fixed, Removed, Security, Internal (nothing you notice in the app).
Notes for 1.13 and the first versions are on the [releases page](https://github.com/Erik-Ellertson/space-draw/releases).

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

[1.14]: https://github.com/Erik-Ellertson/space-draw/compare/v1.13...v1.14
