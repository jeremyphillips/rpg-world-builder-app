/** Adopted form families (evaluator resolver + canonical API paint at boundaries). */
export const FORM_VALIDATION_ADOPTED_FAMILIES = [
  {
    id: 'content-hub',
    surfaces: [
      'ContentFormDef create/edit shells (useContentFormSubmit)',
      'species edit (useContentFormSubmit)',
      'feat create (useContentFormSubmit)',
      'skill proficiency edit (useContentFormSubmit)',
      'location create (useContentFormSubmit)',
      'organization create modal (useContentFormSubmit)',
      'duplicate content dialog (useRunnerFormSubmit)',
      'pilot nouns: monsters, spells, classes, equipment (useContentFormSubmit; not proven by shell drift alone)',
    ],
    behavioralTestPaths: [
      'apps/dashboard/src/features/content/species/lib/species-edit-validation-pipeline.integration.test.tsx',
      'apps/dashboard/src/features/content/feats/lib/feat-create-validation-pipeline.integration.test.tsx',
      'apps/dashboard/src/features/content/skill-proficiencies/lib/skill-proficiency-edit-validation-pipeline.integration.test.tsx',
      'apps/dashboard/src/features/content/locations/components/create/location-create-invalid-submit.integration.test.tsx',
      'apps/dashboard/src/features/content/organizations/components/create/organization-create-modal-validation.integration.test.tsx',
      'apps/dashboard/src/features/content/lib/forms/shells/edit/content-edit-shell-monster-failed-persist.integration.test.tsx',
      'apps/dashboard/src/features/content/spells/lib/spell-edit-failed-persist.integration.test.tsx',
      'apps/dashboard/src/features/content/classes/lib/class-edit-features-pipeline.integration.test.tsx',
      'apps/dashboard/src/features/content/equipment/lib/equipment-kind-mounted-validation.integration.test.tsx',
    ],
    structuralTestPaths: [
      'apps/dashboard/src/features/content/lib/forms/shells/submit/content-form-submit-drift.test.ts',
    ],
  },
  {
    id: 'campaign',
    surfaces: [
      'campaign create wizard (WizardStepForm + validateCampaignCreateValues / runFormAction)',
      'campaign settings (useRunnerFormSubmit)',
      'invite member dialog (useRunnerFormSubmit)',
    ],
    behavioralTestPaths: [
      'apps/dashboard/src/features/campaign/lib/campaign-create-wizard-step.integration.test.tsx',
      'apps/dashboard/src/features/campaign/lib/campaign-settings-invalid-submit.integration.test.tsx',
      'apps/dashboard/src/features/campaign/lib/campaign-invite-runner.integration.test.tsx',
    ],
    structuralTestPaths: [
      'apps/dashboard/src/features/campaign/lib/campaign-form-validation-adoption.test.ts',
    ],
  },
  {
    id: 'public-auth',
    surfaces: ['login and signup Form (useAuthFormSubmit + runFormAction)'],
    behavioralTestPaths: [
      'apps/public/src/features/auth/components/login-form.test.tsx',
      'apps/public/src/features/auth/components/signup-form.test.tsx',
    ],
    structuralTestPaths: ['apps/public/src/features/auth/lib/auth-form-adoption.test.ts'],
  },
  {
    id: 'subclass-editor',
    surfaces: [
      'subclass detail editor (useRunnerFormSubmit + isolated FormUiProvider)',
      'class Subclasses tab (no parent badge/focus for subclass-session issues)',
    ],
    behavioralTestPaths: [
      'apps/dashboard/src/features/content/classes/lib/subclass-edit-invalid-submit.integration.test.tsx',
      'apps/dashboard/src/features/content/classes/lib/subclass-session-tab-isolation.integration.test.tsx',
    ],
    structuralTestPaths: [
      'apps/dashboard/src/features/content/classes/lib/subclass-save-runner.test.ts',
    ],
  },
  {
    id: 'content-master-detail',
    surfaces: [
      'master-detail row validation (useContentFormPresentationIssues)',
      'inline title (useFieldIssue)',
      'monster statistics panel',
    ],
    behavioralTestPaths: [
      'apps/dashboard/src/features/content/lib/forms/validation/content-form-producer-mounted.test.tsx',
    ],
    structuralTestPaths: [
      'apps/dashboard/src/features/content/lib/forms/validation/content-form-tab-ownership.test.ts',
    ],
  },
  {
    id: 'quick-npc',
    surfaces: ['quick npc authoring (deferred; FORM_VALIDATION_ADOPTION_ALLOWLIST)'],
    behavioralTestPaths: [],
    structuralTestPaths: [],
  },
] as const

export type FormValidationAdoptedFamily = (typeof FORM_VALIDATION_ADOPTED_FAMILIES)[number]
