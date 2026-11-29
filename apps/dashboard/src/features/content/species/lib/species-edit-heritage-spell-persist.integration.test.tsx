/**
 * @vitest-environment jsdom
 */
import { QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { buildContentPurposeSelectors, DEFAULT_CONTENT_CAMPAIGN_ACCESS } from '@rpg/contracts'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { SENSE_SET_ID } from '@rpg/contracts'
import type * as VocabularyFeature from '@/features/vocabulary'
import { makeTestQueryClient } from '@/test/render'
import { TabbedForm, collectTabbedFormResolverItems, FormUiProvider } from '@rpg/ui/form'

import { DEFAULT_SYSTEM_RULESET_ID } from '@rpg/contracts'
import { makeContentFormCtx, TEST_CAMPAIGN_ID } from '../../lib/fixtures/content-form-ctx'
import { augmentTabsWithHoistedName } from '../../lib/forms/shells/layout/content-schema-form-tabs.lib'
import {
  loadContentEditFormState,
  resolveContentFormSchema,
} from '../../lib/forms/shells/edit/content-edit-load'
import {
  useContentFormSubmit,
  useContentFormSubmitProducerBinding,
} from '../../lib/forms/shells/submit/content-form-submit'
import { CampaignAccessFormProvider } from '../../lib/campaign-access/campaign-access-form-context'
import { prepareSerializedContentFormWrite } from '../../lib/forms/submit/prepare-serialized-content-form-write.lib'
import { pickSpell } from '@/test/fixtures/pick'
import { makeSpell } from '@/test/fixtures/factories/spell'

import { TIEFLING } from '../fixtures'
import { buildSpeciesTabs, type SpeciesFormValues } from './species-form-fields'
import { speciesFormDef } from './species-form-def'

const tieflingHoldPersonId = 'srd-cc-5.2.1:hold-person'
const holdPerson = makeSpell({
  id: tieflingHoldPersonId,
  slug: 'hold-person',
  name: 'Hold Person',
  level: 2,
  status: 'published',
})
const fireBolt = pickSpell('fire-bolt')

const prepareWriteSpy = vi.hoisted(() => vi.fn())
const persistSpy = vi.hoisted(() => vi.fn())

vi.mock('@/features/vocabulary', async (importOriginal) => {
  const vocabulary = await importOriginal<typeof VocabularyFeature>()
  return {
    ...vocabulary,
    useVocabularySet: () => ({
      data: vocabulary.buildSeedVocabulary(SENSE_SET_ID, (set) => set),
      isPending: false,
      isError: false,
    }),
  }
})

beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = () => false
    HTMLElement.prototype.setPointerCapture = () => {}
    HTMLElement.prototype.releasePointerCapture = () => {}
  }
  if (!HTMLElement.prototype.scrollIntoView) {
    HTMLElement.prototype.scrollIntoView = () => {}
  }
})

function loadTieflingEdit() {
  const entity = {
    ...TIEFLING,
    catalogLayer: 'system' as const,
    status: 'published' as const,
    overlayRevision: 0,
    campaignAccess: DEFAULT_CONTENT_CAMPAIGN_ACCESS,
  }
  const optionsCtx = makeContentFormCtx({
    rulesetId: TIEFLING.rulesetId ?? DEFAULT_SYSTEM_RULESET_ID,
    mode: 'edit',
    entityId: entity.id,
    spellCatalogStatus: 'ready',
    spellCatalogById: new Map([[holdPerson.id, holdPerson]]),
    options: {
      spells: buildContentPurposeSelectors([fireBolt]),
    },
  })
  const loaded = loadContentEditFormState({
    def: speciesFormDef,
    entity,
    optionsCtx,
    campaignId: TEST_CAMPAIGN_ID,
    entityId: entity.id,
  })
  const schema =
    resolveContentFormSchema(speciesFormDef, loaded.layoutCtx, loaded.validationIntent) ??
    speciesFormDef.schema
  const allTabs = augmentTabsWithHoistedName(
    buildSpeciesTabs(loaded.layoutCtx),
    speciesFormDef.nameField(loaded.layoutCtx),
  )
  const resolverFields = collectTabbedFormResolverItems(allTabs)
  const formKey = `species-edit:${entity.id}`

  return {
    entity,
    loaded,
    schema,
    allTabs,
    resolverFields,
    formKey,
  }
}

function renderTieflingEditPersistHarness() {
  const { loaded, schema, allTabs, resolverFields, formKey } = loadTieflingEdit()

  function Harness() {
    const producerBinding = useContentFormSubmitProducerBinding()
    const { onSubmit, formError, ProducerBoundary } = useContentFormSubmit<SpeciesFormValues>({
      producerBinding,
      def: speciesFormDef,
      ctx: loaded.layoutCtx,
      commitValidationIntent: 'publish',
      fallbackMessage: 'Could not update species.',
      invalidPresentation: {
        resolverFields,
        formId: formKey,
      },
      prepareWrite: (values, form) => {
        const prepared = prepareSerializedContentFormWrite({
          def: speciesFormDef,
          values,
          form,
          inputCtx: {
            creatureTypeVocabulary: loaded.layoutCtx.creatureTypeVocabulary,
          },
          validationIntent: 'publish',
          operation: 'update',
          rulesetId: loaded.layoutCtx.rulesetId,
        })
        prepareWriteSpy(prepared)
        return prepared
      },
      persist: async (wireInput) => {
        await persistSpy(wireInput)
      },
    })

    return (
      <FormUiProvider fields={resolverFields} publishPresentationEnabled>
        <TabbedForm
          id={formKey}
          schema={schema as never}
          tabs={allTabs}
          defaultValues={loaded.defaultValues}
          onSubmit={onSubmit}
          formError={formError ?? undefined}
          validationPresentation="progressive"
          publishPresentationEnabled
          producerBoundary={ProducerBoundary}
          footer={(form) => (
            <button
              type="button"
              onClick={() => {
                void onSubmit(form.getValues(), form).catch(() => undefined)
              }}
            >
              Save changes
            </button>
          )}
        />
      </FormUiProvider>
    )
  }

  return render(
    <QueryClientProvider client={makeTestQueryClient()}>
      <MemoryRouter>
        <CampaignAccessFormProvider>
          <Harness />
        </CampaignAccessFormProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function findHoldPersonInPayload(payload: unknown): boolean {
  return JSON.stringify(payload).includes(tieflingHoldPersonId)
}

describe('species edit heritage spell persist', () => {
  beforeEach(() => {
    prepareWriteSpy.mockReset()
    persistSpy.mockReset()
    persistSpy.mockResolvedValue(undefined)
  })

  it('retains abyssal Hold Person spell id in the prepared publish payload', async () => {
    const user = userEvent.setup()
    renderTieflingEditPersistHarness()

    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(prepareWriteSpy).toHaveBeenCalledTimes(1)
      expect(persistSpy).toHaveBeenCalledTimes(1)
    })

    const prepared = prepareWriteSpy.mock.calls[0]![0]
    expect(findHoldPersonInPayload(prepared.payload)).toBe(true)
    expect(persistSpy.mock.calls[0]![0]).toEqual(prepared.payload)
  })
})
