# Monsters org completion — verification baseline

Captured **2025-12-03** after parent reorg evidence commit `97ef44c66`.

## Artifact counts

| Metric                               | Value |
| ------------------------------------ | ----: |
| `*.test.*` under `monsters/`         |   141 |
| `*.stories.*`                        |    21 |
| `*.snap`                             |     3 |
| Colocated tests outside `__tests__/` |     0 |

## Dual-project Vitest (pre-triage)

| Project                  | Failing files | Failing tests |
| ------------------------ | ------------: | ------------: |
| `vitest.node.config.ts`  |             7 |             7 |
| `vitest.jsdom.config.ts` |             8 |            13 |
| **Distinct owners**      |        **15** |        **20** |

Expanded failure lines: repo root `.tmp/monsters-vitest-failures.log` (local, gitignored).

## Path guards (monsters-related)

| Guard                                      | Result                                                                                                                       |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `trait-eslint-guard.test.ts`               | pass                                                                                                                         |
| `monster-acquisition-eslint-guard.test.ts` | pass                                                                                                                         |
| `form-slot-literal-ratchet.test.ts`        | fail — slot drift in feats/species/save-authoring (out of monsters initiative; same class as parent `typecheck`/`lint` debt) |

Inventory and triage notes: follow-up plan `monsters_org_completion_fd2ded12` (Cursor plans).
