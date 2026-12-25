# Bug Records

One persisted record per bug, created and maintained by the
[`fix-bug` skill](../../.opencode/skills/fix-bug/SKILL.md) so any agent (or
human) can resume a diagnosis without the original chat session, and can
search past root causes before debugging a new symptom.

- **Template:** [`TEMPLATE.md`](./TEMPLATE.md) — copy it to
  `docs/bugs/<slug>.md` (kebab-case slug) and fill it in.
- **Repair record vs. spec:** corrected behavior belongs in the domain spec
  (`docs/specs/<domain>.md`); the bug file records *how the bug was
  diagnosed and fixed* (reproduction, baseline, root cause, tasks,
  decisions, gates) and links to the spec(s) it updated.

## Lifecycle

1. **Intake (Step 1):** copy the template; record symptom, expected vs.
   actual, and search this folder for prior similar bugs.
2. **Reproduce (Step 2):** record `FIX_BASE`, reproduction command/evidence,
   and red proof. If not reproducible, keep `status: investigating`/`blocked`,
   record hypotheses tried — do not guess a fix.
3. **Root cause (Step 3):** record exact `file:line` root cause, ruled-out
   hypotheses, sibling paths checked, and the minimal fix plan — before
   editing production code.
4. **Fix (Step 4):** regression test red-first, then minimal fix green;
   tick tasks in the same atomic commits; log approach changes. Behavior
   corrections also update the relevant domain spec in the same PR.
5. **Gate (Step 5):** verify reproduction passes and root cause is resolved;
   append the gate table here.
6. **Close (Step 7):** set `status: done`, record root cause, key commits,
   and spec links under Completion. Closed files stay as history.
