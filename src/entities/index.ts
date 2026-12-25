// Live runtime entities (fish, decorations, food) will live here.
// The Entity lifecycle contract is in src/core/entity.ts (#7).
// Dependency rules: see docs/ARCHITECTURE.md (entities never import ui/).
export { DemoEntity } from './demo-entity.ts';
export type { DemoEntityOptions } from './demo-entity.ts';
