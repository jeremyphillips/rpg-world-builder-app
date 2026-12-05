import { describe, expect, it } from 'vitest'

import { createEmptyCharacterBuilderDraft } from '@rpg/contracts'

import { createStandaloneBuilderContextFixture } from '../../lib/fixtures/character-builder-fixtures'
import { createBuilderSessionValidationState } from '../builder-session-validation.lib'
import { INITIAL_BUILDER_SESSION } from '../builder-session.types'
import { decideBuilderSession } from '../decide-builder-session'

const context = createStandaloneBuilderContextFixture()
const scopeKey = 'character-builder:test'
const emptyDraft = createEmptyCharacterBuilderDraft()
const seedDraft = {
  ...createEmptyCharacterBuilderDraft(),
  identity: { name: 'Seeded' },
}

function view(overrides: Partial<Parameters<typeof decideBuilderSession>[1]> = {}) {
  return {
    scopeKey,
    draft: emptyDraft,
    hydrated: true,
    context,
    hasPendingRestore: false,
    ...overrides,
  }
}

describe('decideBuilderSession', () => {
  it('enters awaiting_restore when hydration finds a stored draft and keeps seed in session', () => {
    const withSeed = decideBuilderSession(
      { ...INITIAL_BUILDER_SESSION, seed: seedDraft },
      view({ hasPendingRestore: true }),
      { type: 'hydration_settled', scopeKey, failed: false },
    )

    expect(withSeed.session.phase).toBe('awaiting_restore')
    expect(withSeed.session.seed).toBe(seedDraft)
    expect(withSeed.command).toEqual({ type: 'none' })
  })

  it('commits a seed once when entering editing without restore', () => {
    const decision = decideBuilderSession({ ...INITIAL_BUILDER_SESSION, seed: seedDraft }, view(), {
      type: 'hydration_settled',
      scopeKey,
      failed: false,
    })

    const editing = decideBuilderSession(
      { ...INITIAL_BUILDER_SESSION, seed: seedDraft, phase: 'hydrating' },
      view(),
      { type: 'hydration_settled', scopeKey, failed: false },
    )

    expect(editing.session.phase).toBe('editing')
    expect(editing.command).toEqual({ type: 'commitDraft', draft: seedDraft })

    const again = decideBuilderSession(editing.session, view(), {
      type: 'hydration_settled',
      scopeKey,
      failed: false,
    })
    expect(again.command).toEqual({ type: 'none' })
    void decision
  })

  it('discard restore commits the seed and continue leaves store restore to the hook', () => {
    const awaiting = {
      ...INITIAL_BUILDER_SESSION,
      phase: 'awaiting_restore' as const,
      seed: seedDraft,
      hydratedScopeKey: scopeKey,
    }

    const discard = decideBuilderSession(awaiting, view({ hasPendingRestore: true }), {
      type: 'restore_discard',
    })
    expect(discard.session.phase).toBe('editing')
    expect(discard.command).toEqual({ type: 'commitDraft', draft: seedDraft })

    const continued = decideBuilderSession(awaiting, view({ hasPendingRestore: true }), {
      type: 'restore_continue',
    })
    expect(continued.session.phase).toBe('editing')
    expect(continued.session.seed).toBeNull()
    expect(continued.command).toEqual({ type: 'none' })
  })

  it('ignores duplicate submit while submitting', () => {
    const submitting = decideBuilderSession(
      { ...INITIAL_BUILDER_SESSION, phase: 'editing' },
      view(),
      { type: 'submit' },
    )
    expect(submitting.session.phase).toBe('submitting')

    const duplicate = decideBuilderSession(submitting.session, view(), { type: 'submit' })
    expect(duplicate.session.phase).toBe('submitting')
    expect(duplicate.command).toEqual({ type: 'none' })
  })

  it('ignores submit success for a different scope key', () => {
    const submitting = {
      ...INITIAL_BUILDER_SESSION,
      phase: 'submitting' as const,
      submitted: { scopeKey: 'old-scope', draft: emptyDraft },
    }

    const ignored = decideBuilderSession(submitting, view({ scopeKey: 'new-scope' }), {
      type: 'submit_success',
      scopeKey: 'old-scope',
    })
    expect(ignored.command).toEqual({ type: 'none' })
    expect(ignored.session.phase).toBe('editing')
    expect(ignored.session.submitted).toBeNull()

    const accepted = decideBuilderSession(submitting, view({ scopeKey: 'old-scope' }), {
      type: 'submit_success',
      scopeKey: 'old-scope',
    })
    expect(accepted.command).toEqual({ type: 'clearDraft' })
    expect(accepted.session.submitted).toBeNull()
  })

  it('returns submit_failed without clearing the store draft', () => {
    const submitting = {
      ...INITIAL_BUILDER_SESSION,
      phase: 'submitting' as const,
      submitted: { scopeKey, draft: emptyDraft },
    }

    const failed = decideBuilderSession(submitting, view(), { type: 'submit_failure' })
    expect(failed.session.phase).toBe('submit_failed')
    expect(failed.command).toEqual({ type: 'none' })
  })

  it('clears validation on submit_success for the submitted scope', () => {
    const validation = createBuilderSessionValidationState({
      issues: [{ code: 'identity_name_required', message: 'Name required', stepId: 'identity' }],
      stepIds: ['identity'],
    })
    const submitting = {
      ...INITIAL_BUILDER_SESSION,
      phase: 'submitting' as const,
      submitted: { scopeKey, draft: emptyDraft },
      validation,
    }

    const accepted = decideBuilderSession(submitting, view({ scopeKey }), {
      type: 'submit_success',
      scopeKey,
    })
    expect(accepted.session.validation).toBeNull()
  })

  it('resets validation to null when the builder scope changes', () => {
    const session = {
      ...INITIAL_BUILDER_SESSION,
      phase: 'editing' as const,
      hydratedScopeKey: 'character-builder:old',
      validation: createBuilderSessionValidationState({
        issues: [{ code: 'identity_name_required', message: 'Name required', stepId: 'identity' }],
        stepIds: ['identity'],
      }),
    }

    const next = decideBuilderSession(session, view({ scopeKey: 'character-builder:new' }), {
      type: 'scope_changed',
      scopeKey: 'character-builder:new',
    })

    expect(next.session.validation).toBeNull()
    expect(next.session.phase).toBe('hydrating')
  })
})
