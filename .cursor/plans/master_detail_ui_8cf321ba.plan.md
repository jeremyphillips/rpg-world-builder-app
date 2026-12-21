---
name: Master-detail availability and shared UI controls
overview: Follow-up to completed B8 — **initiative accept-with-notes @ 90af580db**. SB-capture waived 2026-12-20; follow-ups F-embed-null, V-vis-eslint-domain, P-preview-assert deferred.
todos:
  - id: audit
    content: Source inventory and dashboard compiler baseline recorded. Verify live selection, validation navigation and baseline stories before rollout
    status: completed
  - id: button-contract
    content: Canonicalize primary, md and icon-md names, derive button contracts and unify semantic CSS dimensions
    status: completed
  - id: button-enforcement
    content: Migrate all consumers, close styling bypasses and prove type, CSS and runtime enforcement
    status: completed
  - id: status
    content: Lock icon and typography pairs in the shared status label and migrate equivalent consumers
    status: completed
  - id: visibility
    content: Share availability count, visibility decision and Show/Hide rendering across overview and navigation
    status: completed
  - id: selection
    content: Make initial selection, exclusions, recovery and filtering deterministic across master-detail collections
    status: completed
  - id: preview
    content: Keep selected authoring previews readable while excluding unavailable rows from effective content
    status: completed
  - id: monster-preview-regressions
    content: Restore configured Skeleton weapon rules and render both Lich spell editors without internal binding diagnostics
    status: completed
  - id: row-interactions
    content: Remove untouched new rows without confirmation and disable every editing control in excluded rows
    status: completed
  - id: row-layout
    content: Align attack distance labels and keep availability separators centered across shared consumers
    status: completed
  - id: acceptance
    content: Verify real consumers, accessibility and regression cases, update owner documentation and obtain independent review
    status: completed
isProject: false
---

# Master-detail availability and shared UI controls

## Scope and decision status

Implementation scope. This initiative starts from [completed B8](customization_ui_adoption_426cd34d.plan.md) in the feature checkout at 64dcf9a1f. It owns shared presentation and navigation refinements. B8 remains the record for customization identity, saved changes, access permissions, modal staging and recovery. Preserve those contracts. Dirty-state remediation, persistence redesign and new overlay semantics are outside scope.

Use these interaction defaults. Keep section totals stable across availability changes, reveal all unavailable rows in the panel when deliberately disabling one, show a recovery empty state when all are hidden, and use sm for header recovery with xs for Show/Hide. Preserve overview mutation behavior. All acceptance criteria below are mandatory. Execution is separate from plan authoring. Sequence orders work without reducing scope. Continue independent work if one area is blocked.

## Baseline audit

### Observed baseline at 64dcf9a1f

Read-only inspection of the feature checkout. The tracked tree was clean. This is diagnostic evidence only. Refresh changed paths before implementation and read applicable AGENTS routes. No implementation or independent acceptance is claimed.

**Compiler finding.** From apps/dashboard, `node_modules/.bin/tsc -p tsconfig.json --noEmit --incremental false --pretty false` with TypeScript 6.0.3 exited 2 with 194 error diagnostics. The config includes src and .storybook. The @rpg/ui types export points to src/index.ts. The compiler reaches components/master-detail/editor/internal/status-row.tsx and reports TS2322 at 51:17 for variant="link" and TS2367 at 34:7 for a redundant unsupported comparison after narrowing. The existing union already catches link. There is no evidence of an excluded file or a weak variant union causing this particular escape. Prior verification records do not establish a successful full type-check at this tree or explain the historical merge decision.

At runtime link misses BUTTON_VARIANT_TO_APPEARANCE and the text-only branch of resolveButtonAppearance, leaving no appearance or standalone hover decoration. Remove the redundant comparison and invalid variant at this caller. Check the real workspace compiler in addition to focused rendering tests. The other diagnostics are unclassified. Compare by file, code and cause at rollout. Never use 194 as a tolerated ceiling or claim a clean run on a smaller total. Report unrelated blockers separately.

### Button migration inventory

TypeScript AST scan of named JSX tags in apps and packages. Paths containing test, stories, fixture, storybook or __mocks__ were counted separately. Columns overlap. Omitted means no explicit JSX attribute and may include forwarded values. These counts establish exposure, not a violation count or a permanent allowlist.

| Tag | Non-fixture sites | Variant omitted | Literal default or icon size | Explicit className | JSX spread | Fixture sites |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Button | 292 | 70 | 16 | 53 | 13 | 224 |
| ButtonLink | 40 | 16 | 0 | 4 | 0 | 8 |
| ActionButton | 28 | 1 | 1 | 7 | 0 | 17 |
| SubmitButton | 4 | 4 | 0 | 0 | 1 | 25 |
| SplitButton | 2 | 2 | 0 | 0 | 0 | 5 |
| ButtonDropdown | 6 | 4 | 0 | 1 | 3 | 22 |

Direct Button sites span dashboard (204), UI (67), bench (18) and campaign-invite (3). Include public for ButtonLink and SubmitButton. One direct Button uses literal default appearance, one uses link, 14 use variant expressions and 20 use size expressions. All 16 flagged direct sizes are icon. The only non-fixture direct identifier call to buttonVariants found was resolve-button-appearance.ts. This syntax inventory cannot prove alias, re-export, config-driven, child-element or dynamic spread safety. Cover those separately with symbol-aware checks and type tests.

- Button and ButtonLink share resolveButtonAppearance. ButtonLink additionally passes the supplied element into navigation/navigable-link-root.lib.ts, which retains its props and merges linkClassName last. Test conflicting className and style on the child as well as the wrapper. Preserve routing, event handlers, refs and unrelated link consumers.
- ActionButton casts the rest spread to ButtonProps, SubmitButton forwards ButtonForwardingProps, and SplitButton passes both halves through its outline/sm defaults. ButtonDropdown defaults to outline/sm, has a ghost/icon-sm add path and a legacy default fallback. Preserve intentional wrapper defaults explicitly. Cover the split boundary, attached field controls and the add trigger.
- Trace button-valued mappings in field-sizing.variants.ts (combobox and array-add sizes), surface-action-button-size.lib.ts (spacious returns default), optional disclosure, collection add, field recommendation and input-action-group helpers. Avoid global string replacement. Existing geometry expectations extend into density, optional disclosure, array fields, icon-owner exclusivity, selection cards, field recommendations and dashboard customization composition tests.
- CSS baseline differs for text md/lg (32px versus 36/40px) and attached xs (12px versus 11px). Use the canonical scale unless a measured and documented compound adjustment is required. Verify attached perimeter, focus and hit targets before approval.

### Collection and preview trace

- Three production callers of useMasterDetailCollectionAvailability were found. Embedded use-editor-body.ts maps domain selection to form indices, bypasses filtering without access support and supplies visible rows to grouping. use-master-detail-array.ts falls back to index zero for nonempty arrays. Grouped action-sections.tsx aggregates all sections then filters IDs, while use-monster-action-sections.ts uses firstMonsterActionId on initialization and fallback. class-subclasses-tab.tsx supplies resource IDs and overrides, while use-subclass-editor-state.ts selects listItems[0] on missing or null selection. All three require a real empty visible selection even when underlying records exist. Preserve unsupported collections and compute totals before filtering groups.
- resolveMasterDetailPinnedRowId pins any unavailable selection. deriveHiddenUnavailableCount then subtracts it while Hide depends on showUnavailable. This explains a visible first unavailable row with neither action. Remove the competing eligibility path. Update the selection callback contract to handle clearing, stable domain IDs and deliberate reveal separately from incidental selection. duplicateMasterDetailRow copies availability, replaces id and deletes provenance. Preserve that policy.
- useMasterDetailAvailabilityFilter holds local state. content-edit-shell.tsx includes entity, rules signature, authoring generation, overlay version and resetGeneration in formKey. content-schema-form-shell.tsx keys the body by it. Retain panel state above incidental keyed remounts, keyed by session and panel. Use explicit reset/discard signals rather than equating every formKey change with a reset. Verify actual host lifetime before choosing storage.
- build-embedded-master-detail-rows.ts reads local availability or localCampaignAccess.available. Parent narrowing is separate in master-detail-effective-access.lib.ts. Subclass availability uses overrides then entity access and defaults. Preserve local bucket semantics for these paths. Do not convert inherited restriction alone into local exclusion.
- use-catalog-overview-availability.ts and content-overview-availability-ui.lib.tsx both reach buildOverviewAvailabilitySupplement. It branches on the displayed Hide label and pushes history. Master-detail already shares scope math but separately renders count actions. Both existing action renderers use sm. Migrate only availability actions to xs, preserving other ResultSummary supplements, unresolved overlay exceptions and overview history.
- InlineInactiveStatus hardcodes md glyph and repeated xs typography with field-group styling. Direct inactive markup also exists in vocabulary-availability-metadata, content-access-metadata, preview-rail and field-group-summary-trigger. Migrate those inactive branches while retaining their existing metadata and accessible context.
- The selected monster draft facing resolver calls resolveActionStatBlockRulesFacingForForm. Its filtered sectionRows supplies both the selected lookup and reference headings. A missing selection returns incomplete/missing-rules-text. monster-display.ts separately filters effective sections. monster-action-spell-summary.ts filters buildMonsterSpellsInBody and derives save DC through aggregate stat-block lookup. Test those independently before modifying shared derivation. The class feature facing adapters carry availability forward. Source inspection alone does not demonstrate missing text for those or for traits.

### Browser evidence and remaining audit

Chromium at 1180 × 820 on the existing UI Storybook (6006) rendered primitives-button--text-neutral (“Change package”, 14px, 32px high, ui-button__text--default) and primitives-button--text-xs-add (“Add relationship”, 11px, 24px high, ui-button__text--xs). Both emitted separate focus, emphasis and standalone text-action utilities. These are measured baselines, not target classes. The existing server's checkout identity was not independently verified.

Dashboard Storybook (6007) started and served the index. MasterDetailEditorPanel SelectedRow and FormEmbeddedMasterDetailEditor WithFieldError returned blank captures. MasterDetailListPanel Empty navigation timed out after 30 seconds. A separate action probe showed an empty body and subsequent index and iframe requests timed out. The temporary server was stopped. No dashboard render or interaction passes are claimed.

Keep the audit open. Before changing behavior, obtain rendered dashboard baselines for those examples plus Grouped, nested-resource WithRows and monster action WithUnavailableAction and LegendaryActions. The existing WithUnavailableAction fixture places the available Claw before unavailable Tail. Exercise unavailable-first separately to reproduce initial selection. Verify validation-driven reveal, tab return, save-driven remount and dependency cases in real consumers. Capture matching after evidence during implementation. Component tests, repository gates and independent review remain outstanding.

## Architecture and drift prevention

Apply [Architecture SSOT](../../docs/architecture-ssot.md#four-prevention-problems) and the pre-abstraction checklist. Record the production owner, all equivalent callers, intentional exceptions, superseded paths and verification evidence for each boundary. Keep progress exclusively in frontmatter.

| Risk | Required safeguard |
| --- | --- |
| A — duplicate authority | Derive button identity and status sizing from their owners. Use one availability predicate, scope calculation, summary decision and collection selection owner. |
| B — missing integration | Exercise real entry points including forwarded props, specialized editors, unchanged callers and failure paths. Cover new registrations through exhaustive mappings and integration tests. |
| C — orphaned declarations | Trace new exports to production callers. Remove obsolete helpers, barrels, class families, stories and configuration references as part of migration. Preserve coverage by updating tests. |
| D — inconsistent messages | Reuse campaign availability status, action and accessible copy owners. Follow existing domain message formatting boundaries for actual errors. Keep plain UI labels out of domain policy. |

Extend apps/dashboard/src/test/master-detail-enforcement-eslint-guard.test.ts and master-detail-domain-eslint-guard.test.ts with the existing ESLint harness. Restrict internal imports and alternate entry points. Add scoped negative fixtures for feature-defined availability filters, custom summaries and Show/Hide handlers, replacement unavailable headers, hand-rolled status sizing and injected presentation props. Test legitimate body content, scoped adapters and unrelated icons/filters as positive controls. Enforce semantic boundaries rather than banning common words or every occurrence of a glyph. Show that each guard detects a representative regression and runs under normal repository verification.

## Button contract

Use one block, one appearance and one size. Align public names with semantic CSS and migrate in place across private workspaces. No aliases, compatibility reads or legacy fallback branches.

| Previous button input | Required migration |
| --- | --- |
| variant="default" | variant="primary" |
| Missing variant | Specify intended appearance explicitly, preserving primary where previously implicit |
| Unsupported variant="link" on recovery | variant="text" |
| size="default" | size="md" |
| size="icon" | size="icon-md" |
| Omitted size | Resolve centrally to md for labeled buttons. Icon-only wrappers retain their canonical icon tier. |

Keep variant and size prop names. Limit the rename to button vocabulary and forwarding APIs. Preserve unrelated defaults, link navigation semantics and bare icon component vocabulary. Migrate application code, all UI wrappers, configuration defaults, direct resolvers, exported types, re-exports, server consumers, docs, fixtures, tests, stories, snapshots and inspection tools. Semantic wrappers may choose an explicit fixed appearance internally. Callers that choose an appearance must pass a valid one. Do not turn absent, null or unknown variants into primary.

```text
ui-button ui-button--text ui-button--xs     Show / Hide
ui-button ui-button--text ui-button--sm     Make available / Configure availability
ui-button ui-button--primary ui-button--md  Primary action
ui-button ui-button--ghost ui-button--icon-md  Icon action
```

Use the existing button.styles.ts definitions as the identity owner. Define appearances primary, secondary, destructive, warning, outline, ghost, text and attached once. Define labeled and square icon tiers once. Derive public unions, modifier names, valid combinations, runtime validation, class resolver, merge groups, Storybook controls and CSS completeness expectations. Preserve deliberate policy subsets and valid tone combinations. One registration plus CSS must drive a new size. Exhaustive consumers must flag missing adoption. Remove independent size unions, alias normalization and competing maps.

| Labeled size | Typography token | Standard height | Glyph tier |
| --- | --- | --- | --- |
| xs | --text-fine-sm (11px) | 24px | sm |
| sm | --text-xs (12px) | 32px | md |
| md | --text-sm (14px) | 36px | md |
| lg | --text-sm (14px) | 40px | lg |

Use existing semantic tokens. Base CSS owns emphasis, transitions, disabled state and focus-visible through shared rules and tokens. Appearance owns ink, background, padding treatment and decoration. Reuse standalone text-action hover underline and preserve explicit tones. Size owns typography, line height, control height, gap and glyph scale. Preserve square icon targets. Text uses zero inline padding and the shared size scale. Check the existing 32px text md/lg heights against the new scale and document any necessary compact exception at the owner. Attached controls inherit the field perimeter and height with visible group focus. Verify xs typography, split alignment and interaction states. Use compound selectors for justified differences. No separate public geometry scales.

Remove ui-button__text--*, ui-button--attached-{tier}, separate text geometry maps and merge groups. Classify text and attached as appearances. Ensure cn preserves compatible appearance and size, resolves conflicts within each dimension and never substitutes for rejecting consumer overrides. Preserve independent semantic tones and legitimate layout. Check actual row height for recovery and summary actions.

## Button enforcement

Require valid appearances on Button, ButtonLink and direct resolver entry points, including buttonVariants. Reject invalid runtime configuration at the owning boundary with a useful error. Do not emit partial chrome. Audit ActionButton, SubmitButton, dropdowns, attached, split and forwarding contracts for bypasses.

| Consumer responsibility | Policy |
| --- | --- |
| External layout | Allow margin, grid placement, order, responsive visibility, self-alignment and layout-only flex behavior |
| Width allocation | Use a typed supported width input or wrapper where necessary. Preserve intrinsic icon targets. |
| Internal geometry | Disallow height, padding, gap, icon sizing, font size/weight and line height overrides |
| Chrome | Disallow ink, surfaces, borders, rounding, focus, hover, active, disabled styling and semantic class injection |

Prefer typed layout inputs or external wrappers. Remove unrestricted consumer className/style where they defeat the contract. Constrain forwarding and spreads at the final render boundary. Cover aliases, computed classes, cn composition, responsive and important modifiers, direct helper composition and style props. Use static checks for remaining uncovered paths. Demonstrate positive layout and negative override cases. Sweep action-blocker references, usage groups, media details, JSON fields, editable grids and equivalent callers across workspaces. Preserve controls with different semantics through their existing owners.

Extend existing packages/ui/src infrastructure where applicable.

- styles/semantic-control-css-completeness.lib.ts and its tests cover modifiers and property completeness. Check compiled CSS, cascade, focus and hover.
- styles/semantic-control-variants-geometry-ban.lib.ts protects variant modules. Add scoped consumer enforcement for gaps beyond its coverage.
- lib/semantic-control-class-groups.sync.test.ts and lib/utils.semantic-merge.test.ts verify canonical groups and conflict resolution. Update Storybook class inspection and reject obsolete geometry classes.
- Run actual negative type fixtures for missing, unsupported and legacy variants, invalid sizes and illegal combinations. Verify runtime rejection, valid omission of size, rendered modifiers, computed dimensions, text hover, disabled hover suppression, loading, keyboard focus and icon-only controls. Test semantic wrappers and direct server-safe calls. Make the full migration type-clean before accepting either button boundary.

## Status labels

Evolve the existing InlineInactiveStatus owner in @rpg/ui into one small semantic status label. Keep circle-slash for unavailable. Use ui-status-label with an inactive modifier and a single size modifier. Derive both icon and typography from the same size. Expose label and closed semantic inputs only. Keep placement, secondary text, tooltips and issue layout outside the label.

| Placement | Size | Typography | Icon |
| --- | --- | --- | --- |
| Navigation row | xs | --text-fine-xs (10px) | ui-icon--xs |
| Editor header | sm | --text-xs (12px) | ui-icon--sm |

Migrate matching inactive labels in master-detail, entity summaries, campaign overview, content access metadata, vocabulary metadata, PreviewRail and field group summaries. Preserve scoped tone, metadata truncation and diagnostic behavior. Avoid coupling status styling to field-group variants. Keep positive dots and validation alerts independent. Verify accessible labels, decorative icons, wrapping and contrast. Prevent independent font, icon and class overrides.

Keep InlineInactiveStatus as the public owner unless a second equivalent semantic state is established. Avoid a speculative registry or duplicate export. The status owner fixes glyph and semantic tone. The shared navigation and editor renderers choose their respective tiers internally. Other adapters document their tier. No feature-supplied placement, icon, color, size or class override through master-detail. Test computed 10px/10px and 12px/12px pairings at the default root size, zoom alignment, wrapping, contrast and decorative icons. Show one ordinary exclusion status per surface. Suppress duplicate generic banners while retaining inherited restriction explanations, validation and independent diagnostics.

## Shared availability summary

Reuse CampaignAvailabilityFilter, deriveCampaignAvailabilityScope and resolveAvailabilitySummarySupplement. Promote the common logic to the dashboard campaign availability owner. Derive semantic next mode, visible copy and accessible action names together. Never infer behavior from translated display strings. Reuse InlineMetadata and a shared label/action renderer with text xs controls. Preserve unrelated ResultSummary supplements and empty-state actions.

| Mode | Unavailable in scope | Supplement | Click result |
| --- | --- | --- | --- |
| Any | 0 | None | — |
| available | N > 0 | N unavailable · Show | all |
| all | N > 0 | N unavailable · Hide | available |
| unavailable (overview only) | Any | None | — |

Expose only the shared scope, canonical mode and mode-change operation to the summary, with collection context from the owning surface for accessible naming. Derive master-detail's allowed subset from the contracts vocabulary. The shared owner produces semantic action and next mode, copy, action eligibility, separator and text xs rendering. No consumer flags for hidden counts, zero suppression, labels, sizing, variants, render callbacks or independent visibility decisions. Remove duplicate calculations and branches including actionLabel comparisons. Reuse ResultSummary composition without forcing table dependencies on navigation.

Use existing access resolution. Local configuration and effective availability are separate. Preserve existing collection bucket policy for inherited restrictions. Verify enabled, locally disabled, inherited-only and combined restrictions against the registered owner. Never infer local configuration from effective availability, coerce omitted body availability to false, rewrite children when a parent changes or bypass access restrictions. Preserve status and recovery eligibility under B8.

Count matching rows after non-availability filters and before pagination or availability filtering. Keep unresolved overview rows outside the established availability buckets. Preserve search, filter history, pagination policy and special unresolved messaging. Overview owns visible results. Master-detail owns authored section totals and selection. Neither independently decides action eligibility or styling. Remove competing summary calculations and duplicate action renderers.

```text
Overview hidden   6 results · 1 unavailable · Show
Overview shown    7 results · 1 unavailable · Hide

Single section                 Grouped panel
Traits  2                      2 unavailable · Show
1 unavailable · Show           ─────────────────────
                               Actions  3
                               Bonus Actions  1
                               Reactions  1
```

Show the supplement once per panel. Omit the whole line and spacing when all items are available. Keep heading totals stable and retain add controls, validation counts and section ordering. Preserve empty section acquisition behavior. Use accessible names that identify unavailable items and the relevant collection.

Each heading counts authored members in its own section, including unavailable and unsaved additions, excluding deleted rows. A move updates source and destination once. Toggle, hide and reorder do not change totals. The panel counts unavailable members across sections once. Keep existing zero-section creation controls. Distinguish an empty collection (“Traits 0”, “No traits added.”) from filtered empty (“Traits 2”, “2 unavailable · Show”, “No available traits.”). Derive nouns from canonical terms and reuse empty-state copy owners.

## Master-detail visibility and selection

Use the existing collection availability owner for all transitions. Restrict master-detail to available and all. Remove implicit pinning and hidden-count subtraction for ordinary selections. Resolve selection from the visible projection across sections. Keep stable row identity through reordering.

| Event | Expected behavior |
| --- | --- |
| Initial visit or new entity | Available only, first available row in display order |
| All unavailable on initial visit or after Hide | No invisible selection. Show count, Show and a recovery empty state |
| Show | Reveal all and retain selection, or select first visible row |
| Explicit exclusion via switch or Apply | Reveal all in this panel, retain selection. Keep switch menu open, return focus to trigger after dialog Apply |
| Select another row | Preserve mode and visible unavailable rows |
| Hide | Keep eligible selection, otherwise use existing adjacent available selection or clear |
| Restore | Preserve selection and mode. Return to available when no unavailable rows remain |
| Explicit navigation to a hidden issue | Reveal through the same owner before selecting |
| Cancel, unchanged dismissal or rejected write | Preserve selection, mode and values |
| Successful parent Save | Keep visibility for this editor session even across save-driven subtree remounts |
| Parent reset or discard | Recompute available-only selection from the restored collection |
| Selected row deleted | Choose adjacent visible row in display order or clear selection |
| Last unavailable row deleted | Normalize to available-only |
| Duplicate | Preserve existing duplication and permission policy. Select the copy by new stable identity, revealing it through the shared owner if needed |
| Move between sections | Keep the selected identity and update both headings |
| Tab return or incidental remount | Preserve the same session's panel mode and eligible selection |
| Entity switch, fresh session or reload | Initialize available-only without carrying a prior panel's mode |
| Background refresh | Keep eligible selection or reconcile to a visible neighbor without revealing hidden items |
| Cancel confirmation or failed transition | Preserve prior mode, selection and values. Surface failures at the owner |
| Parent save failure after draft update | Retain the draft, mode and selection for correction. Report the failed save |

Key visibility to editing session and panel identity. Avoid global preferences, implicit mount resets and duplicated content-specific initial-selection logic. Only commit explicit exclusion transitions on successful draft updates. Empty or pending data must not reset a deliberate choice during a refresh. Preserve user intent across async resolution. Keep visibility local to the panel. Do not reveal items on mere loading, opening a menu or background changes. Preserve deliberate selection through ordinary rerenders. Test first row unavailable, last available disabled, multiple unavailable sections, zero rows, reload, delete, move, focus return and keyboard recovery. Preserve B8 Make available versus Configure availability rules.

## Selected preview versus effective content

In resolve-action-stat-block-rules-facing-for-form.ts, sectionRows filters via availableBodyRows before selected-ID lookup. Resolve the selected authored row from the complete draft. Preserve the shared rules renderer and dependency diagnostics. Check normalization, heading resolution, weapon and spell summaries, multiattack and legendary references. Avoid mutating availability or globally removing filters.

Keep the selected item's rules readable at normal contrast while editing is disabled. Avoid duplicate status notices. Exclude unavailable content from aggregate live stat blocks, effective detail and gameplay. Check traits and features for equivalent authoring paths. Distinguish genuine missing rules, unavailable dependencies and incomplete configuration from intentional exclusion.

The selected authoring context reads the complete authorized draft. The effective context uses the existing campaign projection. Keep the shared rules engine and existing display adapters. If a distinction must cross the resolver boundary, use one semantic context at the owner. No independent ignoreAvailability, includeDisabled, forcePreview or similar policy switches. Audit actions, bonus actions, reactions, legendary actions, spell summaries, multiattack, monster traits, species traits, class features and other structured rows. Record any intentional effective-only callers.

Exercise an available Multiattack referencing an unavailable Shortsword. Preserve authored reference text where resolvable, show genuine dependency diagnostics and retain existing gameplay eligibility rules. Verify substantive attack and damage text for the selected Shortsword and actual rules for Deathly Teleport across exclusion and recovery. A mounted container alone cannot establish success.

## Monster preview and editor regressions

- **Skeleton → Shortsword.** Reopen preview verification. The current weapon fallback reports missing Equipment even when an equipment entry is selected and challenge proficiency resolves. In the live editor, trace the authored equipment entry ID through normalization, equipment catalog lookup, attack profile, facing body and raw damage completeness check. Identify the first failed step before changing the resolver. Apply damage completeness to the active damage source so catalog-backed damage and any supported authored override follow their own requirements. Only show configuration guidance for a field when editing it can resolve the failure. Preserve distinct catalog and unresolved-reference outcomes.
- **Lich → Spellcasting and Protective Magic.** The current working changes on feat/content-customization-ui use one composite slot as the owner of the omittedComponents array. All three checkboxes update that slot's value. This removes the duplicate ownership in source, and Spellcasting now renders in the operator's check. Keep this implementation and verify both shipped rows, including switching between action and reaction, disclosure clearing, and save/reload.
- **Binding diagnostics.** A genuine duplicate or overlapping binding must still block the conflicting controls and any corresponding invalid submission. The shared master-detail detail body and array-item renderer currently display raw configuration details. The array-item renderer also displays undeclared slot diagnostics, and the save pipeline can return a formatted conflict as an issue message. Trace that issue through the form summary and any other user-facing presentation. Use concise, actionable section or save failure copy and retain paths, regions, and conflict reason in developer diagnostics. Keep independent rules previews available when their data can still resolve. Cover genuine conflicts, missing declarations, and submit-time rejection without exposing field paths, slot names, or region names.

Verify substantive attack and damage rules for the shipped Skeleton in the actual editor, together with a missing or unresolved equipment control case. Exercise catalog-derived damage, any supported explicit override, and an incomplete authored damage roll. Open both shipped Lich rows, verify the rules and editor controls render, change component omissions, and verify the values after save and reload. Add a genuine conflict case that checks for safe failure without exposing internal paths. Run focused tests and record browser evidence against the current implementation before accepting the slice.

## Row interaction and layout refinements

- **Delete an untouched new row immediately.** The generic useMasterDetailArray requestRemove always sets a dialog target. Monster action sections override that request with their own domain-ID confirmation and commitRemove path. Inspect schema array custom remove handlers for equivalent confirmation. At the removal decision boundary, identify newly added rows by stable identity and compare current authored values against the insertion baseline. A default-filled row can be untouched, and form-wide dirty state or the most recently appended ID cannot answer this question. Account for initialization writes, reordering, and the save/reset baseline. Use the normal removal command so selection, focus and any dependency cleanup still run. Verify immediate removal for an untouched new row, confirmation for edited new and existing rows, cancellation, save/reload, and selection when deleting the last row. Preserve separate confirmation for destructive dependent changes.
- **Align melee reach and normal range.** Dual-mode Distance puts reach in a one-third track beside a two-thirds group slot containing the range fields. GroupSlotFieldRenderer delegates to AnatomyFieldRowCluster in an anatomy row. Its inner grid is meant to share label, control and message tracks with reach. Use the screenshot as the product baseline and inspect the actual grid boxes and computed placement, including slot wrappers and the collapsed long-range disclosure, to locate the extra vertical track. Fix the owning row composition or grid participation. Verify corresponding label and control top edges in the real dual-mode editor and the distance-row story. Exercise collapsed and expanded long range, hints and errors, narrow layouts, melee-only and ranged-only.
- **Audit effective disabled state through the full row.** The master-detail panel currently transforms field configs via disableMasterDetailDetailFields. That transform tags slots disabled, but GroupSlotFieldRenderer renders static or computed children from the parent context without propagating the slot flag. Group disclosure chrome also has add/remove commands outside the leaf input renderer. Trace effective disabled state from the selected row through schema fields, group/control/content slots, joined pairs, presence triggers and clear commands, conditional and dynamically composed fields, nested arrays, row actions, rich text, pickers and portals. Verify state at both presentation and mutation boundaries. In Eldritch Burst check Remove proficiency bonus, Normal range, Add long range, Add effect, Add recharge and Add details individually. Every editing control must visibly present disabled state and reject pointer and keyboard edits. Assert form values and dirty state remain unchanged. Preserve readable previews, navigation and intentional recovery actions. Repeat across ordinary and grouped master-detail, nested schema arrays, and the subclass detail consumer of the same disable helper. Record covered control families and intentional exceptions.
- **Stabilize the unavailable count separator.** Navigation and overview share AvailabilityVisibilitySupplement, which puts the count and text button in InlineMetadata. Supporting metadata defaults to wrapping inline flow, and the separator lives inside the action item with leading nonbreaking space in that mode. Inspect actual dot, count and button boxes, inline whitespace, button spacing, and nav container constraints. Check recent history for repeated layout changes. Define spacing and wrapping once at the shared metadata or supplement owner, with a decorative separator centered in the gap, a stable text/button alignment, and a wrap policy that keeps punctuation with its intended neighbor. Verify Show and Hide in navigation and overview at normal and narrow widths, with changing count widths and zoom. Use rendered geometry or visual regression evidence for the dot position and spacing, alongside accessible button name and keyboard checks.

## Verification and acceptance

Exercise the same summary truth table through real overview, single-section, grouped, nested-resource and specialized monster surfaces. Test zero, one and many unavailable, all hidden, search, pagination, history, unavailable-only overview, unresolved overlays and unrelated supplements. Assert exact count, accessible action, rendered text xs control, next mode, selected row and focus. Cover every selection transition, including last available exclusion and cancellation, and verify that content-specific callers cannot inject competing policy.

Run focused affected workspace type checks, component and integration tests, semantic CSS and enforcement tests. Verify rendered sizes, hover, focus, keyboard selection and narrow layouts in stories and browser using the repository dev proxy guidance. Exercise Skeleton → Shortsword, Lich → Deathly Teleport, a single-section collection, staged access, nested resources and a filtered catalog. Compare selected preview and aggregate preview before exclusion, after exclusion, after save/reload and after recovery. Record exact executed checks, failures, blocked runs and evidence for each affected consumer.

Update semantic control CSS, button, status, master-detail and availability guidance at their existing owners. Follow docs/agent-validation.md for current evidence and independent architectural acceptance. Do not inherit B8 review evidence as acceptance. Defer repository hooks and broad checkpoint gates until requested.

## Refinement verification on feat/content-customization-ui

Live and focused evidence was collected on working changes based on plan commit b7effd158. The reviewed monster weapon and omission fixes were committed independently as 88bf9f68c. An isolated snapshot of that commit passed all 51 resolver and component-slot tests. Lich persistence used the concurrent action-detail and save plumbing in the working tree. The working-tree diagnostic and layout refinements remain uncommitted.

- The live Skeleton editor initially reproduced the Shortsword failure with equipment selected. Accepting an empty damage draft as catalog-sourced restored the selected unavailable Shortsword's melee attack roll and 1d6 piercing damage. Both Lich rows rendered rules and Omit components. Live Spellcasting verbal and Protective Magic somatic omissions survived save and reload independently. Restore components followed by a second save/reload restored both original empty lists. Genuine topology conflict was checked in focused editor and submission tests.
- A fresh live build showed that opening blank Custom action controls adds an empty description and a blank limited-use kind. After initializing those fields at acquisition, the untouched Custom action was removed with no dialog. Giving a new row a title still produced a confirmation and Cancel preserved the row. Temporary modifications were discarded. Other acquisitions, save/reload and dependency cases remain open.
- On Eldritch Burst, all 21 native controls matched browser disabled state after staged exclusion and reselection. The pointer probe initially opened the range picker despite its disabled fieldset. After propagating the group slot's explicit disabled flag, pointer and keyboard attempts on the six reported controls left observed values, checked state and expansion state unchanged. The staged exclusion was discarded. A second live sweep found no enabled editing controls inside the disabled fieldsets for Protective Magic (15), Spellcasting (66), Multiattack (10), Eldritch Burst (19 visible), and the Tiefling Otherworldly Presence trait (24). All staged exclusions were discarded. Fighter and Wizard originally crashed in a render loop. Independent investigation traced it to the subclass availability registration effect and its unstable parent callback. The stable callback restores the Fighter editor without dependency changes. Champion retained staged exclusion across detail reselection, all 26 visible editing controls were disabled, and pointer and keyboard probes of nested array and rich-text controls left their values and expansion state unchanged. A reload confirmed the staged exclusion was never saved. Wizard also rendered on the final build. All 18 visible controls were disabled after exclusion and restored through the availability action. The final class/detail regression passed 28 tests with one skip, the subclass/runner suite passed 70, and the dynamically resolved disabled array fixture passed.
- Live dual-mode reach and normal-range control tops matched at 966 CSS pixels in the collapsed layout. With long range expanded, all three control tops matched at 417.5 CSS pixels. Navigation Show and Hide had symmetric four-pixel margins with zero vertical center difference at 900 pixels; Hide also passed at the default viewport. The overview initially had a separate presentation path. After routing it through the same component, overview Show and Hide also measured four-pixel margins and zero center difference at 900 pixels.
- Final live checks on the working tree: Fighter → Fighting Style → Feat choice had 10 disabled controls. Pointer and keyboard attempts on Grant actions and Remove left all observed values and expansion states unchanged and opened no menu. Staged exclusion was discarded. An untouched new Lich Attack roll was removed immediately with no dialog after acquisition began recording the default proficiency value.
- Deathly Teleport lifecycle, live: the selected excluded row rendered 60-foot teleport and 11 (2d10) Necrotic damage. The persisted effective stat block omitted it. Staged recovery retained selected rules, and save/reload restored the action and rules to the effective stat block. Re-exclusion was saved to restore the original setting. After reload, effective detail omitted it again while the selected editor still rendered the rules. An earlier attempted save with an incomplete draft action produced a validation issue, and reload confirmed neither the draft nor recovery was persisted.
- The focused acquisition, field-array, blocked-save, and overview suite passed all 64 tests. Standard edit and runner regressions verify no persistence and safe user-facing feedback on binding conflicts. Seven dashboard Storybook canvases were rendered and captured at 1180 × 820 using the original stories, dashboard decorators and styles, and a focused static build with documentation metadata disabled.
- Focused dashboard tests passed 112 with one skipped. The separate overview and navigation run passed 32 with one skipped. Focused UI layout/slot tests passed 16. The broader UI array run reported 82 passed, 8 failed and 2 skipped across its three files. Failures included array headings, disclosure spacing and an anatomy-grid fixture. All eight UI array failures also occur on the committed baseline. Workspace type checks still fail. The dashboard-local compiler diagnostics decreased from 179 baseline to 172 with no new file-and-code pairs in the final comparison, after correcting seven diagnostics at the audited boundaries. The UI package-local comparison matched the baseline at 24 diagnostics, with no new file-and-code pairs. See the final verification evidence before accepting any slice. Repository pre-push, root build and coverage remain outside this checkpoint.

## Workflow state

- Classification: Standard (multi-slice)
- Active stopping boundary: execute approved plan through eligible slices; one commit per verified slice; stop at dispatch limit or exhausted remediation
- Authority order: plan body and frontmatter; B8 contracts preserved; user execute + one-commit-per-slice
- Retry limit: 2 per criterion
- Remediation counters: F-audit-1: 1/2; button-contract: 1/2; button-enforcement: 2/2 + investigate + extra remedi
- Run dispatch limit: 48 (user authorized increase for subclass fix and final acceptance)
- Dispatches used: 48
- Premium authorizations: (none)
- Original initiative base tree: `3c91e4914f30385510e75e1cdf57bc1e6a64be30` (HEAD `64dcf9a1fb52557da233a886c99554b401be9f40`)
- Repository/worktree and session start tree: `/Users/jeremyphillips/Development/rpg-world-builder-app` @ `3c91e4914f30385510e75e1cdf57bc1e6a64be30` (feat/content-customization-ui)
- Current HEAD / tree: `90af580db` / `b55d555648313196a531237eac34ed5ca08651fa` (dirty — save-subclass WIP; plan edits)
- Review evidence by full dispatch ID:
  - subclass-and-disabled-closeout: accepts verified subclass and monster paths. Remaining dynamic array concern addressed at the resolver boundary with a focused passing test. Subclass and disabled owner changes committed at 642de0453.
  - subclass-loop-investigation: Radix callback patch did not fix the live loop and was removed. App parent callback registration was the cause.
  - subclass-and-disabled-review: deficient on runner stamp registration, recursive disabled group slots, and discard of stale subclass availability overrides. Corrected each at its owning boundary.
  - refinement-preview-closeout: accept scoped monster weapon and omission fixes. Full initiative unverified. The failed-persist integration depends on concurrent save plumbing and was excluded from 88bf9f68c.
  - refinement-preview-review: deficient pending weapon override tests and focused Lich slot run. Added catalog damage, partial override rejection and full override assertions, then passed 75 focused tests.
  - `wf-master-detail-ui-20261219T165636Z-f997c7` assignment review audit: accept-with-notes; F-audit-3 deferred
  - `wf-master-detail-ui-20261219T170957Z-8c1927` assignment review button-contract: accept-with-notes
  - `wf-master-detail-ui-20261219T174354Z-77cafe` assignment review button-enforcement: accept-with-notes
  - `wf-master-detail-ui-20261219T175105Z-a99f16` assignment review status: accept-with-notes; visual-vocabulary drift + entity-summary tier notes; model ok
  - `wf-master-detail-ui-20261219T180800Z-c91e03` assignment review visibility: accept-with-notes; model ok
  - `wf-master-detail-ui-20261219T181800Z-8f3c2a` assignment review selection: accept-with-notes; F-audit-3 closed; model ok
  - `wf-master-detail-ui-20261219T182500Z-9c3d12` assignment review preview: accept-with-notes; model ok
  - `wf-master-detail-ui-20261219T183000Z-f4b8e1` final verify + initiative review recommendation: **deficient** — SB-capture unmet; model ok
  - `wf-master-detail-ui-20261220T230409Z-a7f3e2` implement row-layout: shared overview supplement routing + tests; model ok
  - `wf-master-detail-ui-20261220T230558Z-b8e4f3` verify row-layout: **verified** (5-file vitest 14 pass @ `664d4e8` pre-commit); model ok
  - `wf-master-detail-ui-20261220T230812Z-d9a1c4` verify acceptance SB-capture: **partial** — audit stories exist; no 1180×820 artifacts @ `90af580db`; model ok
  - `wf-master-detail-ui-20261220T231116Z-e2f8a1` final acceptance closeout: **deficient** — SB-capture deferred per user 2026-12-20; initiative review stale vs `90af580db`; hook line present; model-check script ok:false (log correlation only)
  - `wf-master-detail-ui-20261220T231123Z-f7c2e9` initiative review @ 3c91e4914→`90af580db`: **accept-with-notes** (F-embed-null, P-preview-assert, V-vis-eslint-domain deferred; MD eslint guard residual accepted); model ok (hook)
- Protected paths and hashes: (none)
- Active assignment: none (initiative accept-with-notes @ `90af580db`; dispatch limit reached)
- Last completed assignment:
  - Dispatch: `wf-master-detail-ui-20261220T231123Z-f7c2e9`
  - Agent and kind: verifier / review (initiative)
  - Criterion IDs: acceptance closeout
  - Post-tree: commit `90af580db`
  - Model observation: ok (`composer-2.5`, hook)
  - Verdict: accept-with-notes
- Previous completed assignment:
  - Dispatch: `wf-master-detail-ui-20261219T183000Z-f4b8e1`
  - Agent and kind: verifier / final (initiative)
  - Criterion IDs: acceptance closeout
  - Post-tree: commit `ad1a1c458` / `5e3f2be10e43d0917b106cda82da33c0d71c3fa8`
  - Model observation: ok (`composer-2.5`, count=1)
  - Verdict: deficient (SB-capture only hard gate)
- Open findings:
  - F-embed-null: embedded selection does not propagate `null` reconcile — follow-up (non-blocking)
  - V-vis-eslint-domain: optional domain eslint guard fixtures — follow-up
  - P-preview-assert: Deathly Teleport rules depth in tests — follow-up
  - MD enforcement-eslint-guard: 5 pre-existing subsystem failures (improved from 11 @ `204f81f6e`) — not initiative blocker
- Closed findings: F-audit-3; S-doc-1; S-tier-1; S-css-1; V-vis-doc (@ `ad1a1c458`); **SB-capture** waived (user 2026-12-20 — exclude dashboard Storybook 1180×820 canvas archives for initiative accept; live browser evidence in plan § Refinement verification retained)
- Decisions and waivers: one commit per verified slice (user 2026-12-19); Storybook baselines on operator-warm `:6007` (user 2026-12-19); dispatch limit raised to 36 (user 2026-12-19 resume visibility); Storybook capture deferred to acceptance (user 2026-12-19); **SB-capture criterion excluded for initiative accept** (user 2026-12-20)
- Slice log:
  - audit @ `7cd796354` / `ebec0be9…`
  - button-contract @ `edd4dc204` / `838e029c…`
  - button-enforcement @ `e8bf9240a` / `003c13f2…`
  - status @ `204f81f6e` / `54a1282f…` — ui-status-label inactive xs/sm; review accept-with-notes
  - visibility @ `a37de890d` / `073914b2…` — shared visibility summary + xs Show/Hide; review accept-with-notes
  - selection @ `1776191c6` / `b803a4dc…` — selection owner + visibility session; review accept-with-notes
  - preview @ `3877940b0` / `ee086d6e…` — selected preview from full draft; review accept-with-notes
  - acceptance docs @ `ad1a1c458` / `5e3f2be1…` — visual-vocabulary, entity-surfaces, availability.md, ui-status-label CSS completeness
  - row-layout @ `90af580db` / `b55d5556…` — overview routes `AvailabilityVisibilitySupplement`; verify 14 pass
- Criterion outcomes: audit–acceptance **verified**; SB-capture **deferred** (user waiver 2026-12-20)
- Checkpoint reason: **48/48 dispatches** — initiative closed accept-with-notes @ `90af580db`
- Next action on resume: none for this initiative; Dev Bench follow-ups **BENCH-005**–**BENCH-008** (2026-12-20); uncommitted save-subclass WIP separate from accept tree
- Orchestrator execution @ `90af580db`: dashboard bundle **71 pass / 1 skip**; row-layout **14 pass**; MD editor/subclass **28 pass / 1 skip**; resolver/array/guard **98 pass / 5 fail** (residual); UI **24 pass / 1 skip**
