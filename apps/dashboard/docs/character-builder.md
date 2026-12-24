# Character builder (dashboard)

Dashboard integration for the concentration-mode character builder at
`/characters/new`. Contracts engine, resolvers, and validation live in
`@rpg/contracts`; this doc covers dashboard-specific wiring.

Contracts layering (draft vs resolution vs mutation helpers) →
[packages/contracts/docs/character-builder/architecture.md](../../../packages/contracts/docs/character-builder/architecture.md).

Resolver catalog: [packages/contracts/docs/character-builder-resolvers.md](../../../packages/contracts/docs/character-builder-resolvers.md).

Picker chrome audit (equipment / spells / proficiencies):
[character-builder-picker-chrome.md](./character-builder-picker-chrome.md).

## Host contract

Cross-feature hosts import **`CharacterBuilderPageShell`** and
**`CharacterBuilderShell`** only from `@/features/character` — see
[components/builder/README.md](../src/features/character/components/builder/README.md).

### `CharacterBuilderHostProps`

`CharacterBuilderShell` (alias `CharacterBuilderShellProps`) is a thin controller over
step chrome, preview, validation display, and footer navigation. Routes and onboarding
panels supply acquisition-specific behavior through props:

| Prop             | Responsibility                                                                                                   |
| ---------------- | ---------------------------------------------------------------------------------------------------------------- |
| `context`        | `CharacterBuildContext` — rules scope, catalog, acquisition kind, campaign rules when applicable                 |
| `catalog`        | `'loading' \| 'ready' \| 'failed'` — host-derived from build-context queries; shell indexes catalog when `ready` |
| `seed?`          | Optional one-time draft (for example Quick NPC handoff); session commits after hydration via orchestrator        |
| `onSeedApplied?` | Called after the seed draft is committed — hosts typically clear router `location.state`                         |
| `submit`         | Async create/onboarding API call; receives finalized wire input from shell finalize helper                       |
| `onSubmitted`    | Navigation after successful submit (route-owned)                                                                 |
| `onExit`         | Cancel/back navigation (route-owned)                                                                             |

The shell does **not** embed route paths or TanStack mutations — only the props above.

### PageShell vs Shell

| Component                       | Owns                                                                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **`CharacterBuilderPageShell`** | `ViewportWorkspace` + full-width `PageShell` exactly once per builder route; optional route heading (onboarding campaign title) |
| **`CharacterBuilderShell`**     | Step rail, level control, step panel, preview rail, footer Continue/Create, draft-restore prompt, validation alerts             |

Routes wrap: `CharacterBuilderPageShell` → load gate → `CharacterBuilderShell`.

Production hosts today:

- `routes/character-create.tsx` — standalone PC
- `npc/routes/npc-create.tsx` — campaign NPC (optional `seed` / `onSeedApplied`)
- `campaign/.../campaign-onboarding-new-character-panel.tsx` — campaign PC onboarding

Entry surfaces and finalize routing → [character-acquisition.md](./character-acquisition.md).

### Session orchestrator (sole draft writer)

Editable draft state lives in a scoped Zustand store
(`store/character-builder-store.ts`, keyed by `resolveCharacterBuilderDraftKey`).
Only **`useBuilderSession`** (`session/use-builder-session.ts`) calls `commitDraft`
and `clearDraft` on that store.

- **`decideBuilderSession`** — pure phase machine: hydrate, restore prompt, editing,
  submitting, submit failure.
- **Edit routing** — `apply-builder-session-edit.lib.ts` delegates to contracts
  `applyBuilderFieldPatch`, `applyBuilderGraphChange`, choice and equipment helpers;
  successful edits emit `draft_edit` → `commitDraft`.
- **Hooks** — `useCharacterBuilderStore` exposes read-only draft snapshots and restore
  UI fields; orchestrator code uses `useCharacterBuilderStoreApi` for writes.

Step components and shell chrome call `builderSession.actions` — not the store API
directly.

### Step props (capability-shaped)

Steps do **not** extend the shell dispatcher bag (`CharacterBuilderStepContentProps`).
Shared reads live in `lib/builder/builder-step-props.types.ts`:

- `BuilderStepBaseProps` — `context`, `draft`, `validationIssues` for steps that do not
  consume mechanical resolution
- `BuilderStepResolvedProps` — `resolution` + `validationIssues` only; draft/context come
  from `resolution` so they cannot disagree with the resolved build

Write capabilities are composed with `Pick<BuilderStepSessionMutations, …>` (including
`applyGraphChange`). The presentation map adapts the dispatcher bag into each step’s
declared props — exhaustive, compile-checked field lists, not unrestricted spreads onto
step components.

Mechanical preview uses `useCharacterBuildResolution` / session `resolution` from the
same committed draft. Graph proposals (species/class/level removals) surface modals in shell
chrome before `confirmGraphProposal` commits. Confirmation checks the current store draft
and context and returns `stale` on mismatch. The safe action receives initial focus.
For direct subclass or heritage removal, warn only about other decisions that would be
lost. The graph edit owns both heritage fields and the generic choice writer cannot set them.

### Submit and navigation

Create and onboarding **routes** own:

- Which mutation runs inside `submit` (`useCreateCharacter`, `useCreateNpc`,
  `useCompleteCampaignOnboarding`, …)
- Post-success navigation in `onSubmitted` and cancel in `onExit`

The shell runs local step/final validation, optional advisory confirmation, then
`finalizeBuilderCharacter` before invoking `submit`. API trust and persistence semantics →
[packages/contracts/docs/character-builder/persistence-trust.md](../../../packages/contracts/docs/character-builder/persistence-trust.md).

## Feature layout

Implementation lives in `src/features/character/` — see
[feature README](../src/features/character/README.md) for routes and key files.

## Species size (BENCH-001)

A species definition may permit more than one size (`sizes` on the species
record). The builder draft
(`packages/contracts/src/rpg/runtime/character-builder/draft/draft.ts`) and the
character sheet store a species id and an optional heritage id. The species
step writes that id and clears heritage. Choosing one permitted size is not
implemented.

## Step readiness (BENCH-120)

Advanced steps (Feats, Equipment, Spells, Proficiencies) use a **derived readiness**
layer from contracts instead of ad-hoc empty/blocked branches in each step view.

| Layer         | Module                                                             | Role                                                                  |
| ------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------- |
| Contracts     | `resolveBuilderStepReadiness`                                      | Single source of truth for blocked / N/A / empty / choices / complete |
| Dashboard lib | `lib/builder/builder-step-readiness.lib.ts`                        | Message-only vs interactive UI; proficiencies section filtering       |
| UI            | `components/builder/steps/shared/builder-step-readiness-panel.tsx` | Renders readiness `message` + `helperText`                            |
| Rail          | `lib/builder/builder-step-visual-status.ts`                        | Maps readiness → `StepStatus` (`locked` = not applicable)             |

### Proficiencies partial block

When no class is selected, readiness is `blocked` with `classDependentBlocked: true`.
The step shows the class dependency notice while preserving origin language choices;
class-dependent choice sections (saving throws, skills, tools, weapons, armor) remain
hidden until a class is chosen.

### Dependency presentation

| State                           | Presentation                                                                  |
| ------------------------------- | ----------------------------------------------------------------------------- |
| Equipment / Spells `blocked`    | Muted message (`BuilderStepReadinessPanel`)                                   |
| Proficiencies partial `blocked` | Info `Alert` above available content                                          |
| Preview sidebar (no class)      | Same contracts readiness strings via `character-builder-preview-panel.lib.ts` |

### Copy hierarchy

1. `BUILDER_STEPS` title + full `description` (`BuilderStepFrame` subhead)
2. Step rail secondary line via `resolveBuilderStepDescription` (uses optional `compactDescription`)
3. Readiness `message` / `helperText` (`BuilderStepReadinessPanel`)
4. Validation issues (`CharacterBuilderValidationAlert`)

Readiness does not replace `validateCharacterBuild` on Continue / Create.

### Create failures from the API

When create returns structured validation issues (`bad_request` or
`validation_error` with `details.issues`), the review step shows a single
`CharacterBuilderValidationAlert` (no duplicate create-error line). The alert
heading is semantic copy from builder chrome messages (for example, “We couldn't
create this NPC”), not the API transport message. Each issue lists the
user-facing message first; step labels from `BUILDER_STEPS` provide context when
the path maps to a builder step. Raw path and Zod code appear under an optional
“Technical details” disclosure (inline in development). Known issue paths also
mark the matching builder step in the rail; unknown paths stay on the review
alert only. Local builder validation uses the “Complete the required fields”
heading.

### Builder level (phase 1)

- `draft.class.level` is the selected class level (schema: `absoluteLevelSchema`, default `1`).
- `getCharacterBuilderTotalLevel(draft)` — proficiency bonus and preview derivation.
- `getBuilderSelectedStartingLevel(draft)` — starting wealth tier lookup (single-class today).
- `validateBuilderCharacterLevel` / `resolveBuilderLevelConstraints` — context-specific caps; campaign PC requires `level === startingLevel` when that flow is active.
- Preview and finalize share `resolveBuilderMaxHitPoints`; builder finalize sets `xp: null` until experience tracking is modeled.

### Builder level UI (phase 2)

- Shell chrome hosts `CharacterBuilderLevelControl` inline with the page heading at every step.
- Standalone PC and campaign NPC use a selectable level field; campaign PC uses a read-only badge seeded to `startingLevel`.
- Level changes run `pruneInvalidBuilderSelections` on a candidate draft; removals open a confirmation modal before patching.
- Copy lives in `characterBuilderLevelMessages` (`@rpg/contracts`).

### Optional subclass (Class step)

The Class step keeps class and optional specialization on one surface. Draft identity
uses `class.subclassId`; finalize writes `classes[].subclassId` on the first class row
when set. Omission stays valid through Continue and Create. Unlocked subclass feature
grants (including always-prepared domain spells) resolve through the shared active grant
cohort with `subclassFeature` provenance. Facing summaries resolve subclass names from the
builder catalog and use the localized “Subclass unavailable” fallback when a stored id
no longer resolves — never raw ids on player-facing lines.

### Copy layers

Dependent-choice workflow strings (heritage and optional subclass on Class) use a three-layer model:
rules vocabulary, content/ChoiceSet labels, and builder UI messages. Heritage is the
reference implementation.

See [character-builder-copy.md](character-builder-copy.md).

## Related docs

- [architecture.md](../../../packages/contracts/docs/character-builder/architecture.md) (contracts)
- [persistence-trust.md](../../../packages/contracts/docs/character-builder/persistence-trust.md)
- [character-acquisition.md](character-acquisition.md)
- [character-builder-copy.md](character-builder-copy.md)
- [equipment-inventory.md](equipment-inventory.md)

- [feature-structure.md](feature-structure.md)
- [feature-conventions.md](feature-conventions.md)
- [validation-messages.md](../../../packages/contracts/docs/validation-messages.md)
