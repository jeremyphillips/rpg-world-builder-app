/**
 * Recurrence guards for character builder draft mutation (plan §12.5 / §13.3).
 * Step and step-hook surfaces must use BuilderStepSessionMutations from the shell session —
 * not generic patch callbacks, direct store writers, or contracts draft-mutation entrypoints.
 */

export const characterBuilderStepMutationBoundaryMessage =
  'Builder step and step-hook modules route draft edits through BuilderStepSessionMutations on props from the shell session — not direct store access, session edit libs, or generic patch callbacks.'

export const characterBuilderStepContractsMutationHelperMessage =
  'Contracts draft-mutation helpers (applyBuilderFieldPatch, applyBuilderGraphChange, applyEquipmentStepAction) run only in the session orchestrator — steps use typed session commands from props.'

export const characterBuilderStepMergeDraftMessage =
  'mergeCharacterBuilderDraft is session-owned — steps must not merge draft patches locally.'

export const characterBuilderGenericDraftPatchCallbackMessage =
  'Do not add generic draft patch callbacks on builder steps (for example onDraftChange or commitDraftEdit) — use applyFieldPatch, applyChoiceSelection, applyGraphChange, or applyEquipmentAction from BuilderStepSessionMutations.'

export const characterBuilderParallelGraphCallbackMessage =
  'Use applyGraphChange from BuilderStepSessionMutations — do not declare a parallel onGraphChange step prop.'

export const characterBuilderStepMutationSurfaceFiles = [
  'src/features/character/components/builder/steps/**/*.{ts,tsx}',
  'src/features/character/components/builder/fields/**/*.{ts,tsx}',
  'src/features/character/hooks/use-*-step*.{ts,tsx}',
  'src/features/character/hooks/use-equipment-step.ts',
]

export const characterBuilderStepMutationSurfaceIgnores = [
  '**/*.{test,integration.test,stories}.{ts,tsx}',
]

export const characterBuilderShellStepWiringFiles = [
  'src/features/character/components/builder/shell/**/*.{ts,tsx}',
]

export const characterBuilderShellStepWiringIgnores = [
  '**/*.{test,integration.test,stories}.{ts,tsx}',
]

/** @type {import('eslint').Linter.RuleEntry} */
export const characterBuilderStepMutationImportRestrictions = [
  'error',
  {
    paths: [
      {
        name: '@rpg/contracts',
        importNames: [
          'applyBuilderFieldPatch',
          'applyBuilderGraphChange',
          'applyEquipmentStepAction',
        ],
        message: characterBuilderStepContractsMutationHelperMessage,
      },
    ],
    patterns: [
      {
        group: [
          '**/session/use-builder-session',
          '**/session/use-builder-session.*',
          '**/session/apply-builder-session-edit.lib',
          '**/session/apply-builder-session-edit.lib.*',
          '**/store/character-builder-store',
          '**/store/character-builder-store.*',
          '**/lib/draft/merge-character-builder-draft',
          '**/lib/draft/merge-character-builder-draft.*',
        ],
        message: characterBuilderStepMutationBoundaryMessage,
      },
      {
        group: ['**/hooks/use-character-builder-store', '**/hooks/use-character-builder-store.*'],
        importNames: ['useCharacterBuilderStoreApi'],
        message: characterBuilderStepMutationBoundaryMessage,
      },
    ],
  },
]

/** @type {import('eslint').Linter.RuleEntry} */
export const characterBuilderStepMutationSyntaxRestrictions = [
  'error',
  {
    selector: "CallExpression[callee.name='applyEquipmentStepAction']",
    message: characterBuilderStepContractsMutationHelperMessage,
  },
  {
    selector: "CallExpression[callee.name='applyBuilderFieldPatch']",
    message: characterBuilderStepContractsMutationHelperMessage,
  },
  {
    selector: "CallExpression[callee.name='applyBuilderGraphChange']",
    message: characterBuilderStepContractsMutationHelperMessage,
  },
  {
    selector: "CallExpression[callee.name='mergeCharacterBuilderDraft']",
    message: characterBuilderStepMergeDraftMessage,
  },
  {
    selector: "CallExpression[callee.type='MemberExpression'][callee.property.name='commitDraft']",
    message: characterBuilderStepMutationBoundaryMessage,
  },
  {
    selector: "TSPropertySignature[key.name='onDraftChange']",
    message: characterBuilderGenericDraftPatchCallbackMessage,
  },
  {
    selector: "TSPropertySignature[key.name='commitDraftEdit']",
    message: characterBuilderGenericDraftPatchCallbackMessage,
  },
  {
    selector: "Property[key.name='onDraftChange']",
    message: characterBuilderGenericDraftPatchCallbackMessage,
  },
  {
    selector: "Property[key.name='commitDraftEdit']",
    message: characterBuilderGenericDraftPatchCallbackMessage,
  },
  {
    selector: "JSXAttribute[name.name='onDraftChange']",
    message: characterBuilderGenericDraftPatchCallbackMessage,
  },
  {
    selector: "JSXAttribute[name.name='commitDraftEdit']",
    message: characterBuilderGenericDraftPatchCallbackMessage,
  },
  {
    selector: "TSPropertySignature[key.name='onGraphChange']",
    message: characterBuilderParallelGraphCallbackMessage,
  },
  {
    selector: "Property[key.name='onGraphChange']",
    message: characterBuilderParallelGraphCallbackMessage,
  },
  {
    selector: "JSXAttribute[name.name='onGraphChange']",
    message: characterBuilderParallelGraphCallbackMessage,
  },
]
