# Form dirty validation QA — proxy harness

Dev-only browser matrix prerequisites. See [docs/agent-browser.md](../../../../../../../docs/agent-browser.md).

## Enable the harness

1. Run `pnpm dev` and use the proxy origin (default `http://127.0.0.1:8080`).
2. Root **`.env.local`**: `DEV_AGENT_EMAIL`, `DEV_AGENT_PASSWORD` (never commit).
3. Agent user must have **`lastSelectedCampaignId`** (open the dashboard and pick a campaign once).
4. Optional: `FORM_VALIDATION_PROXY_ORIGIN`, `DEV_AGENT_ENV_FILE` (worktrees).

## System record ids (fixed)

| Family  | Id                              |
| ------- | ------------------------------- |
| Monster | `srd-cc-5.2.1:swarm-of-insects` |
| Class   | `srd-cc-5.2.1:fighter`          |
| Spell   | `srd-cc-5.2.1:sacred-flame`     |

## Homebrew fixtures

- Naming: `QA-FormDirty-{family}-{runId}` (`runId` = ISO timestamp with `:` / `.` replaced).
- Create via API: `createFormDirtyQaHomebrewFixtures` in `form-dirty-qa-fixtures.lib.ts` (uses seeded session cookies from Playwright `page.request`).
- **Class create route:** `/app/campaigns/{campaignId}/classes/new` (not the monsters path).
- Cleanup: `cleanupFormDirtyQaHomebrewFixtures` → `DELETE /api/campaigns/{campaignId}/content/{type}/{id}` when available; orphaned ids are returned for the bug log.

## Save lifecycle instrumentation (browser)

In a dev build, enable per tab before Save:

```javascript
window.__FORM_SAVE_LIFECYCLE_ENABLED__ = true
```

Or import `enableFormSaveLifecycleWindowProbe()` from `form-save-lifecycle-window.client.ts`. Read captures via:

```javascript
window.__FORM_SAVE_LIFECYCLE__?.getRecords()
```

## Runtime notes file

After bootstrapping fixtures locally, you may append `campaignId` + created ids to `.tmp/agent-workflow/form-dirty-validation-qa-harness.md` (gitignored).

## Shared module

Import helpers from `form-validation-proxy.harness.lib.ts` and `form-dirty-qa-fixtures.lib.ts`.

Create/edit chrome waits live in `form-dirty-qa-form-chrome.browser.lib.ts` (`waitForContentFormCreateChrome`, `waitForPostCreateEditChrome`).

## Vitest filter pitfall (`-t "create save"`)

There is **no** `it`/`describe` titled `create save`. Filtering with `-t "create save"` matches nothing (everything skipped).

| Intent                                  | Correct target                                                                                                            |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Unit: create persist + write gate       | `content-create-stale-persist.test.tsx`                                                                                   |
| Browser: Save draft / Publish on `/new` | `form-dirty-qa-monster-matrix.browser.test.ts` (M4/M5), `form-dirty-qa-class-spell-matrix.browser.test.ts` (C2–C3, S2–S3) |

## Monster matrix runs

- Full matrix (default): omit `FORM_DIRTY_QA_CRITICAL`.
- Critical slice only: `FORM_DIRTY_QA_CRITICAL=1` (P0/M3/M1/M2/M4/M5/M9).

## Targeted scenario runs (performance / reruns)

Comma-separated env vars (same browser process — session seeded once per test file):

| Variable               | Example                      | Effect                                                                                                                                |
| ---------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `FORM_DIRTY_QA_IDS`    | `M1,X8`                      | Run only matching scenario blocks in the **executed** matrix file (base id prefix, e.g. `X8` matches `X8 (Swarm)`).                   |
| `FORM_DIRTY_QA_GROUPS` | `monster-dirty,coordination` | Restrict to matrix groups when set (`monster-dirty`, `class-spell-dirty`, `coordination`). With `FORM_DIRTY_QA_IDS`, both must match. |

Examples (proxy on `:8080`):

```bash
FORM_DIRTY_QA_IDS=M1 pnpm --filter @rpg/dashboard exec vitest run --config vitest.node.config.ts \
  src/features/content/lib/forms/__tests__/save-lifecycle/form-dirty-qa-monster-matrix.browser.test.ts \
  --testTimeout=600000 --hookTimeout=120000

FORM_DIRTY_QA_IDS=X8 pnpm --filter @rpg/dashboard exec vitest run --config vitest.node.config.ts \
  src/features/content/lib/forms/__tests__/save-lifecycle/form-dirty-qa-coordination-matrix.browser.test.ts \
  --testTimeout=300000 --hookTimeout=120000
```

Coordination **X11** expects **Discard changes** to stay disabled while Save is in-flight (intentional policy — see [form-lib-conventions.md § Discard while save is in-flight](../../../../../../docs/form-lib-conventions.md#discard-while-save-is-in-flight)).

Homebrew monster fixtures are skipped when the selected ids do not need them (e.g. `M1` or `X8` only).

Instrumentation appends to `.tmp/agent-workflow/form-dirty-qa-harness-perf-20261217.md` at the end of each matrix run.
