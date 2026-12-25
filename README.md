# Little Reef — 3D Cozy Aquarium

A relaxing, zero-stress 3D aquarium game for the browser, designed for young
children and their parents. Decorate a tank, feed friendly fish, collect
pearls, and enjoy a calm underwater scene — no fish ever dies, gets sick, or
is punished.

> **Status:** Planning / early development. Requirements and roadmap:
> [`aquarium_game_requirements_roadmap.md`](./aquarium_game_requirements_roadmap.md)

## Features

Planned:

- 3D glass tank with animated caustics, rising bubbles, and a day/night mode
- Autonomous stylized fish with procedural swimming and tail wagging
- Tap-to-feed interactions with slow-sinking pellets and heart particles
- 3-layer aquascaping (foreground, midground, background) with ghost-preview
  placement and simple collision detection
- Idle pearl economy with a "Happy Tank" bonus for decorations
- Icon-driven, touch-friendly UI for desktop, tablet, and iPad
- Procedural Web Audio sound effects with a mute toggle
- Auto-save to browser `localStorage`

## Tech Stack

| Layer | Choice |
| --- | --- |
| Language | TypeScript |
| 3D Engine | Three.js |
| Build Tool | Vite |
| UI Overlay | HTML5 / CSS3 (or Tailwind CSS) |
| Audio | Web Audio API |
| Persistence | `localStorage` |

## Getting Started

> The Vite + TypeScript + Three.js project is not scaffolded yet. Once it is,
> the standard workflow will be:

```bash
npm install
npm run dev      # start the development server
npm run build    # production build
```

## Roadmap

See [`aquarium_game_requirements_roadmap.md`](./aquarium_game_requirements_roadmap.md)
for the functional requirements and phased development plan.

## Design Concepts

UI mockups live in [`docs/concepts/`](./docs/concepts/README.md) — reference
only, not runtime assets.

## Contributing

Contributions are welcome. Please read
[CONTRIBUTING.md](./CONTRIBUTING.md) and our
[Code of Conduct](./CODE_OF_CONDUCT.md) before opening a pull request.

## Security

Please report vulnerabilities privately as described in
[SECURITY.md](./SECURITY.md). Do not open a public issue for security reports.

## License

Released under the [MIT License](./LICENSE). Copyright © 2026 Toan Le.
