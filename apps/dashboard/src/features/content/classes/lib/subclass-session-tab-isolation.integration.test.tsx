/**
 * @vitest-environment jsdom
 *
 * Mounted class TabbedForm + real ClassSubclassesTab / SubclassDetailEditor:
 * subclass-session validation stays isolated from parent producer, tab badges, and Review.
 */
import {
  SYSTEM_OVERLAY_INTENT_FIELD,
  type CharacterClass,
  type ResolvedSubclass,
} from '@rpg/contracts'
import { getClassBySlug } from '@rpg/catalog/classes'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import {
  TabbedForm,
  TABBED_FORM_SECTIONS_ARIA_LABEL,
  useFormValidationProducerContext,
  collectCurrentFormValidationProducerIssues,
  isFormValidationProducerSlotStale,
} from '@rpg/ui/form'

import { makeQueryWrapper } from '@/test/make-wrapper'
import { makeCharacterClass } from '@/test/fixtures/factories/character-class'

import { makeContentFormCtx, TEST_CAMPAIGN_ID } from '../../lib/fixtures/content-form-ctx'
import { augmentTabsWithHoistedName } from '../../lib/forms/shells/layout/content-schema-form-tabs.lib'
import {
  loadContentEditFormState,
  resolveContentFormSchema,
} from '../../lib/forms/shells/edit/content-edit-load'
import { resolveContentFormNavigationFields } from '../../lib/forms/shells/host/content-form-host-projection'
import { useContentFormSubmit } from '../../lib/forms/shells/submit/content-form-submit'
import { buildClassTabs, type ClassFormValues } from './class-form-fields'
import { classFormDef } from './class-form-def'
import type * as UseSubclassesModule from '../hooks/use-subclasses'
import type * as CampaignAccessFormStateModule from '../../lib/campaign-access/campaign-access-form-state'

import { SUBCLASSES_FOR_FIGHTER } from '../fixtures'
import { CampaignAccessFormProvider } from '../../lib/campaign-access/campaign-access-form-context'
import { SubclassDetailEditor } from '../components/subclasses/subclass-detail-editor'
import type { SubclassFormValues } from './subclasses/subclass-form-fields'
import { evaluateSubclassFormDocument } from './subclasses/subclass-form-document-evaluate.lib'
import { subclassFormDef } from './subclasses/subclass-form-values'

const RULESET_ID = 'srd-cc-5.2.1'

const subclassesListResult = vi.hoisted(() =>
  vi.fn((_campaignId?: string, _classId?: string) => ({
    data: { subclasses: [] as ResolvedSubclass[], overlayFailures: [] },
    isPending: false,
    isError: false,
  })),
)

const createSubclass = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ id: 'sub_new', name: 'Untitled subclass' }),
)
const updateSubclass = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ id: 'sub_existing', name: 'Updated' }),
)
const deleteSubclass = vi.hoisted(() => vi.fn().mockResolvedValue({ status: 'deleted' }))

vi.mock('../hooks/use-subclasses', async (importOriginal) => {
  const actual = await importOriginal<typeof UseSubclassesModule>()
  return {
    ...actual,
    useSubclassesListResult: (campaignId?: string, classId?: string) =>
      subclassesListResult(campaignId, classId),
  }
})

vi.mock('../../lib/campaign-access/campaign-access-form-state', async (importOriginal) => {
  const actual = await importOriginal<typeof CampaignAccessFormStateModule>()
  return {
    ...actual,
    useCampaignAccessForm: () => ({
      isDirty: false,
    }),
  }
})

vi.mock('../components/subclasses/subclass-editor-campaign-access-field', () => ({
  SubclassStagedCampaignAccessDialog: () => null,
}))

vi.mock('../components/subclasses/subclass-usage-references-section', () => ({
  SubclassUsageReferencesSection: () => null,
}))

vi.mock('../hooks/use-subclass-mutations', () => ({
  useCreateSubclass: () => ({
    mutateAsync: createSubclass,
    isPending: false,
  }),
  useUpdateSubclass: () => ({
    mutateAsync: updateSubclass,
    isPending: false,
  }),
  useDeleteSubclass: () => ({
    mutateAsync: deleteSubclass,
    isPending: false,
  }),
}))

const QueryWrapper = makeQueryWrapper()

beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = () => false
    HTMLElement.prototype.setPointerCapture = () => undefined
    HTMLElement.prototype.releasePointerCapture = () => undefined
  }
  if (!HTMLElement.prototype.scrollIntoView) {
    HTMLElement.prototype.scrollIntoView = vi.fn()
  }
})

function ProducerInteractiveIssueProbe() {
  const producer = useFormValidationProducerContext()
  if (!producer) {
    return <output data-testid="interactive-issue-count">0</output>
  }
  const interactive = producer.session.slots.interactive
  const count =
    interactive && !isFormValidationProducerSlotStale(interactive, producer.stamp)
      ? interactive.issues.length
      : collectCurrentFormValidationProducerIssues(producer.session, producer.stamp).length
  return <output data-testid="interactive-issue-count">{count}</output>
}

function systemFighterEntity(): CharacterClass {
  const catalog = getClassBySlug(RULESET_ID, 'fighter')
  expect(catalog).toBeDefined()
  return makeCharacterClass({
    ...catalog!,
    catalogLayer: 'system',
    status: 'published',
  })
}

function loadClassMountedEdit(overrides?: Partial<ClassFormValues>) {
  const entity = systemFighterEntity()
  const optionsCtx = makeContentFormCtx({
    rulesetId: RULESET_ID,
    spellCatalogStatus: 'ready',
    classCatalogStatus: 'ready',
    entityId: entity.id,
    mode: 'edit',
  })
  const loaded = loadContentEditFormState({
    def: classFormDef,
    entity,
    optionsCtx,
    campaignId: TEST_CAMPAIGN_ID,
    entityId: entity.id,
  })
  const defaultValues = {
    ...loaded.defaultValues,
    ...overrides,
  } as ClassFormValues
  const layoutCtx = loaded.layoutCtx
  const schema =
    resolveContentFormSchema(classFormDef, layoutCtx, loaded.validationIntent) ??
    classFormDef.schema
  const tabs = augmentTabsWithHoistedName(
    buildClassTabs(layoutCtx),
    classFormDef.nameField(layoutCtx),
  )
  const resolverFields = resolveContentFormNavigationFields(classFormDef, layoutCtx)
  const formKey = `class-edit:${entity.id}`

  return {
    entity,
    layoutCtx,
    defaultValues,
    schema,
    tabs,
    resolverFields,
    formKey,
    validationIntent: loaded.validationIntent,
  }
}

function renderMountedClassForm(overrides?: Partial<ClassFormValues>) {
  const loaded = loadClassMountedEdit(overrides)
  const persist = vi.fn()

  function Harness() {
    const { onSubmit, formError, ProducerBoundary } = useContentFormSubmit<ClassFormValues>({
      def: classFormDef,
      ctx: loaded.layoutCtx,
      commitValidationIntent: loaded.validationIntent,
      fallbackMessage: 'Could not update classes.',
      invalidPresentation: {
        resolverFields: loaded.resolverFields,
        formId: loaded.formKey,
      },
      prepareWrite: () => {
        throw new Error('prepareWrite must not run when commit validation blocks save')
      },
      persist,
    })

    return (
      <MemoryRouter>
        <QueryWrapper>
          <TabbedForm<ClassFormValues>
            id={loaded.formKey}
            schema={loaded.schema as never}
            tabs={loaded.tabs}
            defaultValues={loaded.defaultValues}
            onSubmit={onSubmit}
            formError={formError ?? undefined}
            producerBoundary={ProducerBoundary}
            footer={
              <>
                <ProducerInteractiveIssueProbe />
                <button type="submit">Save changes</button>
              </>
            }
          />
        </QueryWrapper>
      </MemoryRouter>
    )
  }

  const view = render(<Harness />)
  return { ...loaded, persist, ...view }
}

function tabSections() {
  return within(screen.getByRole('group', { name: TABBED_FORM_SECTIONS_ARIA_LABEL }))
}

describe('subclass session tab isolation (mounted)', () => {
  it('serializes the mounted subclass editor without changing a pinned grant group', async () => {
    const user = userEvent.setup()
    const classId = 'srd-cc-5.2.1:fighter'
    const grantGroups = [
      {
        unlock: { level: 3 },
        grants: [
          {
            kind: 'languageChoice' as const,
            id: 'subclass-language',
            choose: 1,
            categories: ['standard' as const],
          },
        ],
      },
    ]
    const onSave = vi.fn(async (values: SubclassFormValues) => {
      return subclassFormDef.toInput(evaluateSubclassFormDocument(values, {}), classId)
    })
    render(
      <MemoryRouter>
        <QueryWrapper>
          <CampaignAccessFormProvider>
            <SubclassDetailEditor
              renderShell={(body) => body}
              subclassId="existing-subclass"
              isBodyDirty
              classId={classId}
              campaignId={TEST_CAMPAIGN_ID}
              defaultValues={{
                name: 'Example subclass',
                tagline: 'Original tagline',
                description: '',
                features: [
                  {
                    id: 'example-feature',
                    kind: 'custom',
                    name: 'Example feature',
                    level: '3',
                    grantGroups,
                  },
                ],
              }}
              formCtx={{}}
              campaignAccessDialogRef={{ current: null }}
              onValuesChange={() => undefined}
              onAvailabilityChange={() => undefined}
              onSave={async (values) => {
                await onSave(values)
              }}
            />
          </CampaignAccessFormProvider>
        </QueryWrapper>
      </MemoryRouter>,
    )
    expect(screen.getByRole('group', { name: 'Grant groups' })).toBeInTheDocument()
    await user.type(screen.getByLabelText(/tagline/i), ' edited')
    await user.click(screen.getByRole('button', { name: 'Save subclass' }))
    await waitFor(() => expect(onSave).toHaveBeenCalled())
    expect(await onSave.mock.results[0]?.value).toMatchObject({
      features: [{ grantGroups }],
      tagline: 'Original tagline edited',
    })
  })

  it('saves a draft name entered in the shared header', async () => {
    const user = userEvent.setup()
    createSubclass.mockClear()
    renderMountedClassForm()

    await user.click(tabSections().getByRole('button', { name: /^Subclasses/i }))
    await user.click(screen.getByRole('button', { name: /Add subclass/i }))

    const title = screen.getByRole('textbox', { name: /^name$/i })
    expect(title.closest('[data-master-detail-title-row]')).not.toBeNull()
    await user.type(title, 'Rune Knight{Enter}')

    expect(screen.getByRole('navigation', { name: 'Subclasses' })).toHaveTextContent('Rune Knight')
    expect(screen.queryByRole('textbox', { name: /^name$/i })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save subclass' }))

    await waitFor(() =>
      expect(createSubclass).toHaveBeenCalledWith(expect.objectContaining({ name: 'Rune Knight' })),
    )
  })

  it.each(['homebrew', 'system'] as const)(
    'writes a %s subclass rename from the header',
    async (catalogLayer) => {
      const user = userEvent.setup()
      const champion = SUBCLASSES_FOR_FIGHTER.find((subclass) => subclass.slug === 'champion')
      if (!champion) throw new Error('Missing Champion fixture')
      updateSubclass.mockClear()
      subclassesListResult.mockReturnValue({
        data: {
          subclasses: [
            {
              ...champion,
              catalogLayer,
              seedRowIdsByPath: { features: champion.features.map((feature) => feature.id) },
            },
          ],
          overlayFailures: [],
        },
        isPending: false,
        isError: false,
      })

      try {
        const { formKey } = renderMountedClassForm()
        await user.click(tabSections().getByRole('button', { name: /^Subclasses/i }))
        const panel = document.getElementById(`${formKey}-panel-subclasses`)
        if (!panel) throw new Error('Missing Subclasses panel')
        const subclass = within(panel)
        await user.click(await subclass.findByRole('button', { name: 'Edit name' }))
        const title = subclass.getByRole('textbox', { name: /^name$/i })
        await user.clear(title)
        await user.type(title, 'Arena Champion{Enter}')
        await user.click(screen.getByRole('button', { name: 'Save subclass' }))

        const input =
          catalogLayer === 'system'
            ? { [SYSTEM_OVERLAY_INTENT_FIELD]: { set: { name: 'Arena Champion' } } }
            : { name: 'Arena Champion' }
        await waitFor(() =>
          expect(updateSubclass).toHaveBeenCalledWith({
            subclassId: champion.id,
            input: expect.objectContaining(input),
          }),
        )
      } finally {
        subclassesListResult.mockReturnValue({
          data: { subclasses: [], overlayFailures: [] },
          isPending: false,
          isError: false,
        })
      }
    },
  )

  it('blocks subclass persist without parenting producer badges, tab chrome, or Review', async () => {
    const user = userEvent.setup()
    createSubclass.mockClear()
    updateSubclass.mockClear()
    const { formKey } = renderMountedClassForm()

    await user.click(tabSections().getByRole('button', { name: /^Subclasses/i }))
    await user.click(screen.getByRole('button', { name: /Add subclass/i }))
    await user.click(screen.getByRole('button', { name: 'Save subclass' }))

    await waitFor(() => {
      expect(createSubclass).not.toHaveBeenCalled()
      expect(updateSubclass).not.toHaveBeenCalled()
    })

    const subclassName = screen.getByRole('textbox', { name: /^name$/i })
    expect(subclassName).toHaveAttribute('aria-invalid', 'true')

    const basicsPanel = document.getElementById(`${formKey}-panel-basics`)
    const featuresPanel = document.getElementById(`${formKey}-panel-features`)
    const subclassesPanel = document.getElementById(`${formKey}-panel-subclasses`)
    expect(basicsPanel).not.toBeNull()
    expect(subclassesPanel).not.toBeNull()

    expect(subclassName.closest('[data-master-detail-title-row]')).not.toBeNull()

    const saveSubclass = screen.getByRole('button', { name: 'Save subclass' })
    expect(subclassesPanel?.contains(saveSubclass)).toBe(true)

    await waitFor(() => {
      const active = document.activeElement
      expect(basicsPanel?.contains(active)).toBe(false)
      expect(featuresPanel?.contains(active)).toBe(false)
      const activeId = active?.id ?? ''
      expect(activeId.includes(`${formKey}-basics`)).toBe(false)
      expect(activeId.includes(`${formKey}-features`)).toBe(false)
      const focusAvoidsParentInvalidSubmit =
        active === subclassName ||
        active === saveSubclass ||
        activeId.startsWith('subclass-editor-') ||
        activeId === ''
      expect(focusAvoidsParentInvalidSubmit).toBe(true)
    })

    expect(Number(screen.getByTestId('interactive-issue-count').textContent)).toBe(0)
    expect(tabSections().getByRole('button', { name: /^Subclasses/i })).toHaveAccessibleName(
      /^Subclasses$/i,
    )
    expect(tabSections().getByRole('button', { name: /^Subclasses/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(tabSections().getByRole('button', { name: /^Basics$/i })).toHaveAccessibleName(
      /^Basics$/i,
    )
    expect(screen.queryByRole('button', { name: /^Review /i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Review .*subclass/i })).not.toBeInTheDocument()
  })

  it('still badges and presents parent class fields when the parent session fails commit', async () => {
    const user = userEvent.setup()
    const { persist } = renderMountedClassForm({
      features: [
        {
          kind: 'custom',
          name: '',
          level: '1',
          grantGroups: [],
          available: true,
          tables: [],
        },
      ],
    })

    await user.click(tabSections().getByRole('button', { name: /^Features/i }))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(persist).not.toHaveBeenCalled()
      expect(Number(screen.getByTestId('interactive-issue-count').textContent)).toBeGreaterThan(0)
    })

    expect(tabSections().getByRole('button', { name: /Features/i })).toHaveAccessibleName(
      /field needs attention/i,
    )
  })
})
