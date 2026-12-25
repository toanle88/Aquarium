# Contributing

Thanks for your interest in contributing! This project is open source under
the [MIT License](./LICENSE).

## Code of Conduct

This project follows the [Contributor Covenant Code of Conduct](./CODE_OF_CONDUCT.md).
By participating, you agree to abide by it.

## Getting Started

1. Fork the repository and clone your fork.
2. Create a branch from `main`:

   ```bash
   git checkout -b feat/short-description
   ```

   Use a clear branch prefix: `feat/`, `fix/`, `docs/`, `refactor/`, `test/`,
   or `chore/`.

3. Install dependencies and run the dev server:

   ```bash
   npm install
   npm run dev
   ```

## Making Changes

- Keep changes focused: one pull request should address one issue or feature.
- Follow the existing code style and naming conventions.
- Match the project's cozy, kid-friendly tone in UI copy and behaviour —
  avoid harsh penalties, failure states, or text-heavy interfaces.
- Add or update tests where applicable, and make sure the build passes:

  ```bash
  npm run build
  ```

## Commits

Write conventional, imperative commit messages, for example:

```text
feat: add tap-to-feed pellet sinking
fix: constrain OrbitControls to front arc
docs: update roadmap phase 2 checklist
```

## Pull Requests

- Open the PR against `main` with a clear description of what changed and why.
- Link any related issue (e.g. `Closes #12`).
- Keep the diff reviewable; split large changes into smaller PRs.
- Ensure CI (if configured) passes before requesting review.

## Reporting Issues

Use the issue templates where possible. Include steps to reproduce, expected
vs. actual behaviour, and your browser/device information for bugs.

## License

By contributing, you agree that your contributions will be licensed under the
MIT License.
