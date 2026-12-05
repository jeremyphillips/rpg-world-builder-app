import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  monsterActionSectionRows,
  systemDefaultArmorClassRules,
  type MonsterLegendaryAction,
} from '@rpg/contracts'

import { pickMonster, pickSkillProficiency } from '@/test/fixtures/pick'

import {
  buildSpellDisplayContext,
  resolveActionStatBlockRulesFacing,
} from '../../../lib/presentation/resolve-action-stat-block-rules-facing'
import { tryDeriveMonsterStatBlock } from '../../../lib/read-model/monster-display'
import { MonsterActionRulesBody } from '../monster-action-rules-body'

const meta = {
  title: 'Dashboard/Content/Monsters/MonsterActionRulesBody',
  component: MonsterActionRulesBody,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof MonsterActionRulesBody>

export default meta

type Story = StoryObj<typeof meta>

export const LegendaryMechanicalRules: Story = {
  args: { item: {} },
  render: () => {
    const monster = pickMonster('lich')
    const derived = tryDeriveMonsterStatBlock(monster, [], [pickSkillProficiency('perception')], {
      armorClassRules: systemDefaultArmorClassRules(),
    })
    const spellContext = buildSpellDisplayContext({
      monster,
      equipmentById: new Map(),
      catalogState: 'ready',
      magicPropertyProvider: () => undefined,
    })
    const disrupt = monsterActionSectionRows<MonsterLegendaryAction>(
      monster,
      'legendaryActions',
    ).find((row) => row.id === 'disrupt-life')!
    const facing = resolveActionStatBlockRulesFacing(
      disrupt,
      'legendaryActions',
      derived,
      'ready',
      spellContext,
      new Map(),
    )
    return <MonsterActionRulesBody item={facing} />
  },
}

export const SupplementalDescription: Story = {
  args: {
    item: {
      descriptionHtml: '<p>The flames are blue.</p>',
    },
  },
}
