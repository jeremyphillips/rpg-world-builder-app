import { beforeAll, describe, expect, it } from 'vitest'
import { systemDefaultArmorClassRules } from '@rpg/contracts'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm, useFormContext, type UseFormReturn } from 'react-hook-form'

import type { ContentFormCtx } from '../../../../../../lib/forms/registry/content-form-registry'
import {
  resolveMonsterCreateDefaultValues,
  type MonsterFormValues,
} from '../../../../../lib/form/monster-form-values'
import { MONSTER_ADD_SKILL_LABEL } from '../../../../../lib/creature-details/monster-creature-details-form-labels'
import { MONSTER_SKILL_MODIFIER_UNAVAILABLE_TOOLTIP } from '../../../../../lib/statistics/monster-statistics-form-labels'
import { buildMonsterCreatureTypeCollectionRecommendationLayout } from '../../../../../lib/creature-details/monster-creature-type-recommendations.lib'
import { MonsterCreatureDetailsSkillsSlot } from '../skills.slot'

const stealthSkill = {
  id: 'srd-cc-5.2.1:stealth',
  slug: 'stealth',
  name: 'Stealth',
  description: 'Make a Dexterity (Stealth) check.',
  ability: 'dex',
  catalogLayer: 'system',
} as never

const perceptionSkill = {
  id: 'srd-cc-5.2.1:perception',
  slug: 'perception',
  name: 'Perception',
  description: 'Wisdom (Perception) check.',
  ability: 'wis',
  catalogLayer: 'system',
} as never

const mockCtx: ContentFormCtx = {
  campaignId: 'campaign-1',
  skillCatalogStatus: 'ready',
  equipmentCatalogStatus: 'ready',
  armorClassRules: systemDefaultArmorClassRules(),
  skillCatalogBySlug: new Map([
    ['stealth', stealthSkill],
    ['perception', perceptionSkill],
  ]),
}

const dragonSkillCtx: ContentFormCtx = {
  ...mockCtx,
  creatureTypeVocabulary: {
    activeIds: new Set(['dragon', 'fey']),
    labelById: { dragon: 'Dragon', fey: 'Fey' },
    languageAffinitiesById: {},
    monsterRecommendationsById: {
      dragon: { skillRefs: ['perception', 'stealth'] },
      fey: { skillRefs: ['stealth'] },
    },
  },
}

function Harness({
  defaultValues,
  ctx = mockCtx,
}: {
  defaultValues: Partial<MonsterFormValues>
  ctx?: ContentFormCtx
}) {
  const form = useForm<MonsterFormValues>({ defaultValues: defaultValues as MonsterFormValues })
  const rank = form.watch('proficiencies.skills.0.rank')
  return (
    <FormProvider {...form}>
      <MonsterCreatureDetailsSkillsSlot ctx={ctx} />
      <output data-testid="rank">{rank}</output>
    </FormProvider>
  )
}

function SkillSlugProbe() {
  const skill = useFormContext<MonsterFormValues>().watch('proficiencies.skills.0.skill')
  return <output data-testid="skill-slug">{skill ?? ''}</output>
}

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

const skillRowDefaults = {
  ...resolveMonsterCreateDefaultValues(),
  abilityScores: { str: 10, dex: 16, con: 10, int: 10, wis: 10, cha: 10 },
  proficiencies: {
    ...resolveMonsterCreateDefaultValues().proficiencies,
    skills: [{ skill: 'stealth', rank: 'proficient' as const }],
  },
}

describe('MonsterCreatureDetailsSkillsSlot', () => {
  it('shows a plain signed modifier when challenge rating resolves proficiency bonus', () => {
    render(
      <Harness
        defaultValues={{
          ...skillRowDefaults,
          challengeRating: '1',
        }}
      />,
    )

    const modifier = screen.getByText('+5')
    expect(modifier.tagName).toBe('SPAN')
    expect(modifier).toHaveClass('text-sm', 'mr-1')
    expect(screen.queryByRole('checkbox', { name: /Proficient/i })).not.toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Expertise' })).toHaveAttribute(
      'aria-checked',
      'false',
    )
  })

  it('toggles expertise without a challenge rating', async () => {
    const user = userEvent.setup()
    render(<Harness defaultValues={skillRowDefaults} />)

    await user.click(screen.getByRole('checkbox', { name: 'Expertise' }))
    expect(screen.getByTestId('rank')).toHaveTextContent('expertise')
    await user.click(screen.getByRole('checkbox', { name: 'Expertise' }))
    expect(screen.getByTestId('rank')).toHaveTextContent('proficient')
  })

  it('keys proficiencies by skill slug when catalog ids are qualified', () => {
    function PerceptionHarness() {
      const form = useForm<MonsterFormValues>({
        defaultValues: {
          ...resolveMonsterCreateDefaultValues(),
          abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 14, cha: 10 },
          challengeRating: '1',
          proficiencies: {
            ...resolveMonsterCreateDefaultValues().proficiencies,
            skills: [{ skill: 'perception', rank: 'proficient' }],
          },
        },
      })
      return (
        <FormProvider {...form}>
          <MonsterCreatureDetailsSkillsSlot ctx={dragonSkillCtx} />
        </FormProvider>
      )
    }

    render(<PerceptionHarness />)

    expect(screen.getByText('Perception')).toBeInTheDocument()
    expect(screen.getByText('+4')).toBeInTheDocument()
    expect(screen.getByText('14')).toBeInTheDocument()
  })

  it('shows an em dash with tooltip hint when challenge rating is missing', () => {
    render(
      <Harness
        defaultValues={{
          ...skillRowDefaults,
          challengeRating: undefined,
        }}
      />,
    )

    const placeholder = screen.getByLabelText(MONSTER_SKILL_MODIFIER_UNAVAILABLE_TOOLTIP)
    expect(placeholder).toHaveTextContent('—')
    expect(placeholder).toHaveClass('cursor-pointer')
    expect(screen.getByText('DEX +3 · PB —')).toBeInTheDocument()
  })
})

const emptyProficiencies = {
  savingThrows: [],
  skills: [],
  languages: [],
  weapons: { categories: [], items: [] },
} as const

describe('MonsterCreatureDetailsSkillsSlot creature-type recommendations', () => {
  it('shows a recommendation group for dragon with perception and stealth', () => {
    render(
      <Harness
        ctx={dragonSkillCtx}
        defaultValues={{
          ...resolveMonsterCreateDefaultValues(),
          creatureType: 'dragon',
          proficiencies: {
            ...resolveMonsterCreateDefaultValues().proficiencies,
            ...emptyProficiencies,
            skills: [],
          },
        }}
      />,
    )

    expect(screen.getByText('Recommended for Dragon')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add Perception' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add Stealth' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: MONSTER_ADD_SKILL_LABEL })).toBeInTheDocument()
  })

  it('shows combobox popup annotation for recommended skills', async () => {
    const user = userEvent.setup()
    render(
      <Harness
        ctx={dragonSkillCtx}
        defaultValues={{
          ...resolveMonsterCreateDefaultValues(),
          creatureType: 'dragon',
          proficiencies: {
            ...resolveMonsterCreateDefaultValues().proficiencies,
            ...emptyProficiencies,
            skills: [],
          },
        }}
      />,
    )

    await user.click(screen.getByRole('combobox', { name: MONSTER_ADD_SKILL_LABEL }))

    const listbox = screen.getByRole('listbox')
    expect(within(listbox).getAllByText('Recommended for Dragon').length).toBeGreaterThan(0)
  })

  it('stores skill slugs when adding perception from recommendations', async () => {
    const user = userEvent.setup()

    let readSkills: (() => MonsterFormValues['proficiencies']['skills']) | undefined

    function HarnessWithProbe() {
      const form = useForm<MonsterFormValues>({
        defaultValues: {
          ...resolveMonsterCreateDefaultValues(),
          creatureType: 'dragon',
        },
      })
      readSkills = () => form.getValues('proficiencies.skills')
      return (
        <FormProvider {...form}>
          <MonsterCreatureDetailsSkillsSlot ctx={dragonSkillCtx} />
          <SkillSlugProbe />
        </FormProvider>
      )
    }

    render(<HarnessWithProbe />)
    await user.click(screen.getByRole('button', { name: 'Add Perception' }))
    await waitFor(() => {
      expect(readSkills?.()[0]?.skill).toBe('perception')
    })
    expect(readSkills?.()[0]?.skill).not.toContain('srd-cc-5.2.1:')
  })

  it('reopens with one perception row after quick-add when catalog ids are qualified', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }

    function InteractiveHarness({ defaults }: { defaults: Partial<MonsterFormValues> }) {
      const form = useForm<MonsterFormValues>({
        defaultValues: defaults as MonsterFormValues,
      })
      formRef.current = form
      return (
        <FormProvider {...form}>
          <MonsterCreatureDetailsSkillsSlot ctx={dragonSkillCtx} />
          <SkillSlugProbe />
          <output data-testid="skill-count">
            {(form.watch('proficiencies.skills') ?? []).length}
          </output>
        </FormProvider>
      )
    }

    const initialDefaults = {
      ...resolveMonsterCreateDefaultValues(),
      creatureType: 'dragon',
      proficiencies: {
        ...resolveMonsterCreateDefaultValues().proficiencies,
        ...emptyProficiencies,
        skills: [],
      },
    }

    const { rerender } = render(<InteractiveHarness defaults={initialDefaults} />)

    await user.click(screen.getByRole('button', { name: 'Add Perception' }))
    await waitFor(() => {
      expect(screen.getByTestId('skill-slug')).toHaveTextContent('perception')
    })

    const reopenDefaults = structuredClone(formRef.current!.getValues())
    rerender(<InteractiveHarness defaults={reopenDefaults} />)

    expect(screen.getByTestId('skill-count')).toHaveTextContent('1')
    expect(screen.getByTestId('skill-slug')).toHaveTextContent('perception')
    expect(reopenDefaults.proficiencies.skills).toEqual([
      { skill: 'perception', rank: 'proficient' },
    ])
  })

  it('hides recommendation after a skill is added via quick-add', async () => {
    const user = userEvent.setup()
    render(
      <Harness
        ctx={dragonSkillCtx}
        defaultValues={{
          ...resolveMonsterCreateDefaultValues(),
          creatureType: 'dragon',
          proficiencies: {
            ...resolveMonsterCreateDefaultValues().proficiencies,
            skills: [],
          },
        }}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add Perception' }))
    expect(screen.queryByRole('button', { name: 'Add Perception' })).not.toBeInTheDocument()
    expect(screen.getByText('Perception')).toBeInTheDocument()
  })

  it('suppresses recommendations after any skill row is present', () => {
    render(
      <Harness
        ctx={dragonSkillCtx}
        defaultValues={{
          ...resolveMonsterCreateDefaultValues(),
          creatureType: 'dragon',
          proficiencies: {
            ...resolveMonsterCreateDefaultValues().proficiencies,
            skills: [{ skill: 'stealth', rank: 'proficient' }],
          },
        }}
      />,
    )

    expect(screen.queryByText('Recommended for Dragon')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add Perception' })).not.toBeInTheDocument()
  })

  it('uses grouped layout for one eligible value when two are configured by default', () => {
    const layout = buildMonsterCreatureTypeCollectionRecommendationLayout(
      {
        eligible: [{ id: 'perception', label: 'Perception' }],
        suppressSummaryAndMarkers: false,
        summaryText: 'Recommended for Dragon — Perception',
        rowMarkerLabel: 'Recommended',
        comboboxAnnotation: 'Recommended for Dragon',
        layout: null,
      },
      2,
      'Dragon',
      () => undefined,
    )

    expect(layout).toMatchObject({
      sourceLabel: 'Recommended for Dragon',
      items: [{ id: 'perception', label: 'Perception' }],
    })
  })

  it('uses inline single-add when only one skill is configured', () => {
    render(
      <Harness
        ctx={dragonSkillCtx}
        defaultValues={{
          ...resolveMonsterCreateDefaultValues(),
          creatureType: 'fey',
          proficiencies: { ...emptyProficiencies },
        }}
      />,
    )

    expect(screen.getByText('Recommended for Fey — Stealth')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add Stealth' })).toBeInTheDocument()
    expect(screen.queryByText('Recommended for Fey', { exact: true })).not.toBeInTheDocument()
  })
})
