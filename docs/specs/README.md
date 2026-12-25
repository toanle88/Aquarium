# Specs — Living Source of Truth

One spec per domain (`economy.md`, `fish-behavior.md`, …) describing the
**implemented** business rules and invariants, each mapped to its source
files via the metadata header defined in [`../README.md`](../README.md).

Specs describe present truth. Future intent lives in
[`ROADMAP.md`](../../ROADMAP.md); visual inspiration lives in
[`../concepts/`](../concepts/README.md).

New specs are created per-feature as code lands, and updated in the same PR
that changes their behavior.

## Coding standards

Per-technology coding standards live in [`../standards/`](../standards/README.md)
(common rules + one file per technology: TypeScript, Three.js, DOM UI, Web
Audio, toolchain). Standards say *how* to use a technology; domain specs
above say *what the game rules are* — keep the two apart.
