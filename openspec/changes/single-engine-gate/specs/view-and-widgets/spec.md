## MODIFIED Requirements

### Requirement: Atoms end to end
A question built only from atoms SHALL render and return a typed answer through the session process: `collect` and the mod's push SHALL deliver its `results` by item ID, in each conformance configuration, on Node 24 (FR-13, FR-18, FR-21).

#### Scenario: Pushed and collected
- **WHEN** the user answers a question of the five input atoms on the real board
- **THEN** the agent receives one answer whose `results` hold the five values, by push where the mod runs and by `collect` everywhere

### Requirement: Keyboard cases with the platform's keyboard navigation
The weekly smoke run on a macOS runner SHALL turn the system's keyboard navigation on before it starts Firefox and WebKit, so Tab moves through every control in WebKit as it does on Linux and on a developer's Mac. No keyboard case SHALL be skipped, or given another key, for WebKit on macOS (NFR-7, NFR-12).

#### Scenario: Tab reaches Answer on the macOS runner
- **WHEN** the weekly run answers a question with the keyboard only in WebKit on the macOS runner: Tab to the options, Space, Tab to Answer, Enter
- **THEN** Tab reaches Answer within ten presses and the answer is sent, as on Linux

#### Scenario: The setting precedes the browser
- **WHEN** a browser job runs on a macOS runner
- **THEN** keyboard navigation is turned on before the first browser starts, and a browser job on Linux changes no system setting
