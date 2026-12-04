# Verification artifact organization

Repository convention for where **tests**, **stories**, **snapshots**,
**fixtures**, and **artifact-only helpers** live relative to production code.

Production organization and verification-artifact organization are evaluated
**independently**. Prefer production-first directory listings so developers can
identify architectural responsibilities without navigating interleaved
verification noise.

This doc is the SSOT. Agents and humans apply it when authoring or moving files;
the [directory-organization-audit](../.cursor/skills/directory-organization-audit/SKILL.md)
skill audits compliance and migration readiness.

## Decision table

| Decision                                    | Preference                                                                                                                       |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Default placement                           | Nested companion directories: `__tests__/`, `__stories__/`                                                                       |
| Co-location                                 | Narrow exception for isolated modules with **minimal** companion artifacts when the production surface stays obvious at a glance |
| Package-specific exceptions                 | None without demonstrated tooling or architectural need                                                                          |
| Snapshots                                   | Nested with their owning verification artifacts where tooling supports it                                                        |
| Artifact-only helpers / fixtures            | Nested with their owners (identify via implementation + consumer inspection—not filename alone)                                  |
| Hybrid directories                          | Eliminate within the same ownership boundary                                                                                     |
| Global feature-test mirrors                 | Avoid                                                                                                                            |
| Production folders to hide artifact density | Do not create                                                                                                                    |

Treat this as repository policy, not individual preference. Companion density
and navigation cost are judged **independently of production file count**—a
small leaf whose listing is test-dominated still nests (e.g. catalog seed
packages).

## Layout

```text
concern/
  foo.tsx                 # production
  foo.variants.ts         # production companion (not a verification artifact)
  use-foo.ts
  __tests__/
    foo.test.tsx
    foo-helpers.ts        # artifact-only support
  __stories__/
    foo.stories.tsx
```

- **Every** component still gets a CSF3 `*.stories.tsx`; logic-bearing or
  interactive components also get `*.test.tsx` (or `*.test.ts` for pure modules).
  Placement defaults to the nested folders above.
- Basenames still match the production module (`foo.tsx` ↔ `foo.test.tsx` /
  `foo.stories.tsx`).
- Do not mix colocated and nested companions under the same ownership directory.

Component-owned companions and nesting beside `internal/` modules follow the
same ownership rules as production code. Whether a boundary is leaf, family,
subsystem-public, subsystem-internal, or family-private is defined in
[directory-organization.md § Complex component organization](./directory-organization.md#complex-component-organization)
— do not duplicate organization policy in this doc.

## Cross-cutting and shared owners

- Place cross-cutting tests at the **architectural boundary they verify**, still
  using nested companions under that owner when density warrants.
- Keep shared harness and recipes in their established roots—do **not** invent a
  repository-wide mirror of feature trees:

| Owner                         | Role                                        |
| ----------------------------- | ------------------------------------------- |
| `apps/dashboard/src/test/`    | Harness, fixtures, ratchets, render helpers |
| `apps/dashboard/src/stories/` | Cross-cutting Storybook recipes             |
| `packages/ui/src/stories/`    | Design-system catalogs / composites         |

## Tooling before moving companions

When relocating artifacts, verify:

- Vitest `include` globs still match (`**/*.test.*`, nested `__tests__/`)
- Storybook story globs include `__stories__/`
- Snapshot directories stay associated with their owning tests/stories
- Relative imports and fixtures update
- Path-dependent guards/ratchets that exclude `__tests__` / `__stories__` still
  exclude correctly

## Migration and enforcement

Bulk conversion of existing colocated trees and lightweight automated checks are
a dedicated, phased initiative. New and touched ownership boundaries should
follow this convention; do not leave hybrids behind when reorganizing a
directory.

## Related

- Directory organization principles → [directory-organization.md](./directory-organization.md)
- Dashboard feature layout → [feature-structure.md](../apps/dashboard/docs/feature-structure.md)
- Dashboard test kinds / Vitest projects → [testing.md](../apps/dashboard/docs/testing.md)
- `@rpg/ui` authoring → [packages/ui/README.md](../packages/ui/README.md)
- Directory audits → [.cursor/skills/directory-organization-audit/SKILL.md](../.cursor/skills/directory-organization-audit/SKILL.md)
