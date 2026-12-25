import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { screen, act } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { Link } from 'react-router-dom'
import { emptyContentMediaSchema } from '@rpg/contracts'
import userEvent from '@testing-library/user-event'
import type { UseFormReturn } from 'react-hook-form'
import { loadSeedClasses } from '@rpg/catalog/classes'
import { loadSeedSkillProficiencies } from '@rpg/catalog/skill-proficiencies'
import {
  makeEquipment,
  makeFeat,
  makeLocation,
  makeOrganization,
  makeSpecies,
  makeSpell,
} from '@/test/fixtures/factories'
import { makeMonster } from '@/test/fixtures/factories/monster'
import { renderWithDataRouter } from '@/lib/test-router'
import { OrganizationAuthoringProvider } from '../../../../organizations/components/authoring/organization-authoring-context'

import { useState } from 'react'
import { ContentEditCustomizationFormBridge } from '../../../customization/content-edit-customization-surface'

import { makeContentFormCtx, TEST_CAMPAIGN_ID } from '../../../fixtures/content-form-ctx'
import { contentFormRegistry } from '../../validation/content-form-test-registry'
import { loadContentEditFormState } from '../edit/content-edit-load'
import { ContentFormLayout } from '../layout/content-form-shell-layout'
import { persistContentEditUpdate } from '../edit/content-edit-persist.lib'
import {
  pilotClassFormCtx,
  pilotSpellFormCtx,
  pilotMonsterFormCtx,
} from '../../../customization/__tests__/pilot-form-ctx.lib'

const rules = 'srd-cc-5.2.1'
const entities = {
  classes: loadSeedClasses(rules).find((c) => c.slug === 'fighter')!,
  'skill-proficiencies': loadSeedSkillProficiencies(rules)[0]!,
  monsters: makeMonster(),
  equipment: makeEquipment(),
  species: makeSpecies(),
  spells: makeSpell(),
  feats: makeFeat(),
  locations: makeLocation({ kind: 'world' }),
  organizations: makeOrganization(),
}

it.each(Object.values(contentFormRegistry))(
  '$routeKey stays clean on load, revert, and navigation after save',
  async (def) => {
    const key = def.routeKey
    const entity = entities[key]
    const ctx =
      key === 'classes'
        ? pilotClassFormCtx(entities.classes)
        : key === 'spells'
          ? pilotSpellFormCtx
          : key === 'monsters'
            ? pilotMonsterFormCtx
            : makeContentFormCtx({
                equipmentKind: key === 'equipment' ? entities.equipment.kind : undefined,
              })
    const loaded = loadContentEditFormState({
      def,
      entity,
      optionsCtx: ctx,
      formCtx: ctx,
      campaignId: TEST_CAMPAIGN_ID,
      entityId: entity.id,
    })
    const defaults = { ...loaded.defaultValues, media: emptyContentMediaSchema }
    let form!: UseFormReturn
    const client = new QueryClient({ defaultOptions: { queries: { enabled: false } } })
    const change = key === 'classes' ? '8' : 'Changed'
    const path = key === 'classes' ? 'hitDie' : 'name'
    const saved = { ...entity, [path]: key === 'classes' ? 8 : change }
    const persist = vi.fn(async (_values?: unknown, submitForm?: UseFormReturn) => {
      await persistContentEditUpdate({
        def,
        entity,
        campaignId: TEST_CAMPAIGN_ID,
        layoutCtx: loaded.layoutCtx,
        wireInput: { [path]: change },
        form: submitForm ?? form,
        mutation: { mutateAsync: async () => saved },
        queryClient: client,
        setOverlayBaseline: vi.fn(),
        validationIntent: loaded.validationIntent,
      })
    })
    function Editor() {
      const [dirty, setDirty] = useState<boolean | null>(null)
      return (
        <OrganizationAuthoringProvider>
          <Link to="/away">Leave</Link>
          <ContentFormLayout
            def={def}
            ctx={loaded.layoutCtx}
            schema={loaded.schema}
            defaultValues={defaults}
            formMode="edit"
            contentTypeKey={key}
            submitLabel="Save changes"
            submitPending={false}
            formError={null}
            onSubmit={persist}
            campaignId={TEST_CAMPAIGN_ID}
            entityId={entity.id}
            scrollMode="document"
            previewEnabled={false}
            formAccessory={(f) => {
              form = f
              return <ContentEditCustomizationFormBridge form={f} onDirtyChange={setDirty} />
            }}
          />
          <span data-testid="customization-dirty">{String(dirty)}</span>
        </OrganizationAuthoringProvider>
      )
    }
    renderWithDataRouter(
      [
        {
          path: '/edit',
          element: (
            <QueryClientProvider client={client}>
              <Editor />
            </QueryClientProvider>
          ),
        },
        { path: '/away', element: <h1>Away</h1> },
      ],
      {
        initialEntries: ['/edit'],
      },
    )
    const save = screen.getByRole('button', { name: 'Save changes' })
    function check(stage: string) {
      expect.soft(screen.getByTestId('customization-dirty'), stage).toHaveTextContent('false')
      expect.soft(save, stage).toBeDisabled()
    }
    check('mount')
    const original = form.getValues(path)
    act(() => form.setValue(path, change, { shouldDirty: true }))
    expect(save).toBeEnabled()
    expect(screen.getByTestId('customization-dirty')).toHaveTextContent('true')
    act(() => form.setValue(path, original, { shouldDirty: true }))
    check('revert')
    if (key === 'classes') {
      await userEvent.setup().click(screen.getByText('d8'))
      expect(form.getValues('hitDie')).toBe('8')
    } else {
      act(() => form.setValue(path, change, { shouldDirty: true }))
    }
    if (key === 'classes' || key === 'skill-proficiencies') {
      await userEvent.setup().click(save)
      expect(persist).toHaveBeenCalledOnce()
    } else {
      await act(persist)
    }
    check('save')
    expect(String(form.getValues(path))).toBe(change)
    if (key === 'organizations') {
      expect(form.getValues('members.titles.0.sourceTitleId')).toBe(
        entities.organizations.members.titles[0]?.sourceTitleId,
      )
    }
    await userEvent.setup().click(screen.getByRole('link', { name: 'Leave' }))
    expect(screen.getByRole('heading', { name: 'Away' })).toBeInTheDocument()
  },
)
