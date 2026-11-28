# app-shell Specification

## Purpose
Czech-language application shell: navigation between the three modes, responsive layout, accessibility, attribution and a static deployable build.

## Requirements

### Requirement: Three navigable modes in Czech
The app SHALL be a single static page with navigation between "Geometrická hra", "Interaktivní výuka" and "Test geometrické představivosti". All visible text, labels, errors and aria-labels SHALL be Czech. Reloading the page SHALL return to the selected mode (hash-based, no router dependency).

#### Scenario: Switch modes
- **WHEN** the user selects each mode in turn
- **THEN** the corresponding mode is displayed and the URL hash reflects it

#### Scenario: No English UI text
- **WHEN** all screens and states are reviewed
- **THEN** no user-visible English text appears

### Requirement: Responsive, touch-capable layout
The work area SHALL use the available width on desktop and tablet (≥768 px) and remain usable at narrower widths, with controls reachable by touch (≥44 px targets) and the board scaling by viewBox without distortion.

#### Scenario: Tablet
- **WHEN** the viewport is 820×1180
- **THEN** the board and controls are fully visible without horizontal scroll

### Requirement: Accessibility and reduced motion
Every interactive control SHALL be a real, focusable control with an accessible name; no inert or decorative-only controls SHALL be shown. Colour SHALL NOT be the only carrier of state. Animations SHALL respect `prefers-reduced-motion`.

#### Scenario: Keyboard use
- **WHEN** the user tabs through the controls
- **THEN** each control is focusable, labelled and operable with Enter/Space

### Requirement: Attribution and honest disclaimer
A footer or info section SHALL credit the inspiring publications, and state that the app is an independent demo, is not endorsed by UPOL, uses original tasks and is not a validated scientific instrument.

#### Scenario: Disclaimer visible
- **WHEN** any mode is open
- **THEN** the independent-demo disclaimer is reachable in at most one interaction

### Requirement: Static build, no backend, no personal data
The production build SHALL be a static site that works without a server, authentication, database or network calls at runtime, and SHALL NOT collect personal data.

#### Scenario: Offline run
- **WHEN** the built site is served statically with no network beyond the files themselves
- **THEN** all three modes work
