# Form anatomy Phase 0 evidence pack

Durable verification artifacts for **Phase 0** (audit + contracts + gallery). Production anatomy fixes are gated on Phase 0 acceptance.

## Contents

| File                           | Purpose                                                                                                  |
| ------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `axe-contrast-disposition.md`  | 14 ClassReference axe smoke failures; pre-existing / out-of-scope                                        |
| `failure-classification.md`    | Expected-red geometry vs execution failures                                                              |
| `consumer-inventory.md`        | Final Phase 6 disposition summary → [phase6 accounting](../form-anatomy-phase6-production-accounting.md) |
| `baselines/production/phase6/` | Post-recovery production screenshots + reproduce command                                                 |
| `tag-coverage.json`            | 35 `control-parity` ids + geometry story count                                                           |
| `baselines/`                   | Representative PNGs + `baselines/README.md` annotations                                                  |

## Reproduce

From `packages/ui`, Storybook dev server on **port 6006** (UI primitives book).

**Gallery geometry (report mode, default):**

```bash
pnpm exec test-storybook --url http://localhost:6006 --includeTags form-composition-geometry
```

- Writes `packages/ui/.tmp/form-composition-geometry/current/<storyId>.json`.
- Failures are reported in JSON (`failures` count); stories pass unless `FORM_COMPOSITION_GEOMETRY_ENFORCE=1` (enabled in the PR Storybook job for `@rpg/ui`; CSS-zoom stories use `form-composition-geometry-deferred`). Full guard inventory: [form-anatomy-regression-surface.md](../form-anatomy-regression-surface.md).
- **DisclosureTransitionPlay** JSON: `internal-forms-composition-gallery--disclosure-transition-play.json`.

**Control parity:**

```bash
pnpm exec test-storybook --url http://localhost:6006 --includeTags control-parity
```

- Writes `packages/ui/.tmp/control-parity/current/<storyId>.json` for all tagged ClassReference stories even when axe smoke fails (parity runs before `hasFailure` return in `.storybook/test-runner.ts`).
- Re-verify 2026-12-15: **35** JSON files; **14** axe failures (see `axe-contrast-disposition.md`).

Do **not** pass `-u` unless intentionally refreshing smoke snapshots.

## Zoom caveat

`Zoom200Comfortable` / `Zoom400Comfortable` use CSS `zoom` on a 320px-wide fixture. That is **not** identical to browser page zoom (layout/visual viewport). CSS-zoom evidence is recorded in gallery JSON; true 200%/400% browser zoom remains operator-verified (plan **Verification integrity**).

## Invalidation

Evidence is stale when any of these change without re-run:

- `packages/ui/.storybook/test-runner.ts` `postVisit` / tag dispatch
- `form-composition-geometry.ts`, `form-composition-geometry.expected.ts`
- Gallery fixtures or stories under `src/stories/form-composition-gallery/`
- Tagged ClassReference stories (`control-parity`)

After edits, re-run the commands above and refresh notes in this pack (parity file count, disclosure JSON path, failure totals).

## Snapshot hygiene

Test runs may touch unrelated `__snapshots__/**`. Restore only paths reported by:

```bash
git diff --name-only -- '**/__snapshots__/**'
```

Do not blanket-checkout snapshot directories.
