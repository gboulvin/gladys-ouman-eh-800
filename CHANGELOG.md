# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.2.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.2.0] - 2026-12-05

### Changed

- Declared for Finland only (`countries: ["FI"]`): the Gladys catalog of an
  instance located elsewhere no longer lists it in its browse views (the search
  still finds it). Requires Gladys 5.3.0 or later.

## [1.1.0] - 2026-12-03

### Added

- First version of the Ouman EH-800 integration: local HTTP client of the controller, devices for the controller (outside temperature) and for circuit 1 and, when installed, circuit 2 (supply water, valve, room temperature, adjustable room setpoint), with automatic detection of circuit 2 and of the room sensors.
- Scene triggers `home_away_changed` and `alarm_raised`, scene actions to set the home/away mode, the circuit operation mode and the room setpoint or to read the controller, a "Heating status" dashboard widget, and a "Test the connection" button.
- Documentation and manifest texts in English, French, German and Spanish, and a cover image.

### Removed

- The demo devices, weather provider and example scenes of the template.

[Unreleased]: https://github.com/gboulvin/gladys-ouman-eh-800/compare/v1.2.1...HEAD
[1.2.1]: https://github.com/gboulvin/gladys-ouman-eh-800/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/gboulvin/gladys-ouman-eh-800/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/gboulvin/gladys-ouman-eh-800/releases/tag/v1.1.0
