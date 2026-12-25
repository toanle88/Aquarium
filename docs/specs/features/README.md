# Feature Plans

One persisted plan per feature, created and maintained by the
[`build-feature` skill](../../../.opencode/skills/build-feature/SKILL.md)
so any agent (or human) can resume mid-feature without the original chat
session.

- **Template:** [`TEMPLATE.md`](./TEMPLATE.md) — copy it to
  `docs/specs/features/<slug>.md` (kebab-case slug) and fill it in.
- **Present truth vs. delivery record:** behavior rules live in the domain
  spec (`docs/specs/<domain>.md`); the feature file records *how the feature
  was delivered* (plan, baseline, task commits, decisions, gates) and links
  to the domain spec(s) it updated.

## Lifecycle

1. **Create (Step 2, before code):** copy the template, record baseline
   commit, phases/tasks with planned commits, and acceptance criteria.
2. **Resume (Step 1):** if a matching `status: in-progress` file exists,
   read it first and reconcile its checkboxes against `git log` — do not
   replan without checking it.
3. **Execute (Step 3):** tick each task in the same atomic commit that
   completes it. Any scope/approach change updates this file's plan and
   Decisions-and-changes log (user-confirm requirement changes). Behavior
   changes also update the relevant domain spec in the same PR.
4. **Gate (Step 4):** verify diff against this file's acceptance criteria
   and confirm specs/metadata are current; append the gate table here.
5. **Close (Step 6):** set `status: done`, record key commits and domain
   spec links under Completion. Completed files stay in place as history.
