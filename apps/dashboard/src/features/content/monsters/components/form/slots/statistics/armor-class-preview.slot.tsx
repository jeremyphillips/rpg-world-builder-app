import { useFormContext, useWatch } from 'react-hook-form'
import { Icon, InsetPanel, SemanticText, Text } from '@rpg/ui'
import type { MonsterArmorClassResolution } from '@rpg/contracts'

import type { ContentFormCtx } from '../../../../../lib/forms/registry/content-form-registry'

import { deriveMonsterFormDraft } from '../../../../lib/form/monster-form-derivation'
import { monsterUnavailableReasonCopy } from '../../../../lib/read-model/monster-display'
import {
  MONSTER_EQUIPMENT_CATALOG_ERROR,
  MONSTER_LOADING_EQUIPMENT,
} from '../../../../lib/form/monster-form-shell-labels'
import {
  monsterArmorClassAlternativeMessages,
  monsterArmorClassBreakdownRows,
  monsterArmorClassCaption,
  monsterArmorClassDexAdvisory,
} from '../../../../lib/statistics/monster-armor-class-presentation'
import type { MonsterFormValues } from '../../../../lib/form/monster-form-values'

function MonsterArmorClassCatalogNotice({
  equipmentCatalogStatus,
}: {
  equipmentCatalogStatus: ContentFormCtx['equipmentCatalogStatus']
}) {
  if (equipmentCatalogStatus === 'ready') return null
  const message =
    equipmentCatalogStatus === 'error' ? MONSTER_EQUIPMENT_CATALOG_ERROR : MONSTER_LOADING_EQUIPMENT
  return (
    <Text as="span" variant="supporting">
      <SemanticText tone="warning">{message}</SemanticText>
    </Text>
  )
}

function MonsterArmorClassScore({
  resolution,
  unavailable,
}: {
  resolution?: MonsterArmorClassResolution
  unavailable?: string
}) {
  return (
    <div className="flex shrink-0 flex-col items-center justify-center gap-0.5 text-center md:w-[13.75rem] md:border-r md:border-border md:pr-4">
      <span className="text-style-score text-style-score--lg">
        {resolution ? resolution.ac : '—'}
      </span>
      <Text as="p" variant="caption">
        {resolution ? monsterArmorClassCaption(resolution) : (unavailable ?? 'Not set')}
      </Text>
    </div>
  )
}

function MonsterArmorClassBreakdown({ resolution }: { resolution: MonsterArmorClassResolution }) {
  return (
    <dl className="flex min-w-0 flex-1 flex-col md:pl-4">
      <div className="flex flex-col gap-0.5">
        {monsterArmorClassBreakdownRows(resolution).map((row) => (
          <div key={row.id} className="flex items-baseline justify-between gap-3">
            <dt>
              <Text as="span" variant="caption">
                {row.label}
              </Text>
            </dt>
            <dd>
              <Text as="span" variant="caption">
                {row.value}
              </Text>
            </dd>
          </div>
        ))}
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-border pt-1">
        <dt>
          <Text as="span" variant="label">
            Total
          </Text>
        </dt>
        <dd>
          <Text as="span" variant="label">
            {resolution.ac}
          </Text>
        </dd>
      </div>
    </dl>
  )
}

function MonsterArmorClassAdvisories({
  comparisonMessages,
  dexAdvisory,
}: {
  comparisonMessages: readonly string[]
  dexAdvisory?: string
}) {
  if (comparisonMessages.length === 0 && !dexAdvisory) return null
  return (
    <div className="flex flex-col">
      {comparisonMessages.length > 0 ? (
        <div className="flex flex-col gap-0.5">
          {comparisonMessages.map((message) => (
            <Text key={message} as="p" variant="caption">
              {message}
            </Text>
          ))}
        </div>
      ) : null}
      {dexAdvisory ? (
        <Text as="p" variant="micro" className="mt-1">
          <SemanticText tone="neutral" emphasis="low" icon={<Icon name="info" size="xs" />}>
            {dexAdvisory}
          </SemanticText>
        </Text>
      ) : null}
    </div>
  )
}

export function MonsterArmorClassPreview({ ctx }: { ctx: ContentFormCtx }) {
  const form = useFormContext<MonsterFormValues>()
  useWatch({ control: form.control })
  const values = form.getValues()
  if (!values.hitPoints || !values.armorClass) return null

  if (ctx.equipmentCatalogStatus !== 'ready') {
    return <MonsterArmorClassCatalogNotice equipmentCatalogStatus={ctx.equipmentCatalogStatus} />
  }

  const derived = deriveMonsterFormDraft(values, ctx)
  const resolution = derived?.ac.status === 'resolved' ? derived.ac.value : undefined
  const unavailable =
    derived?.ac.status === 'unavailable'
      ? monsterUnavailableReasonCopy(derived.ac.reason, 'armor')
      : undefined
  const rules = ctx.armorClassRules
  const comparisonMessages = resolution ? monsterArmorClassAlternativeMessages(resolution) : []
  const dexAdvisory =
    resolution && rules ? monsterArmorClassDexAdvisory(resolution, rules) : undefined

  return (
    <InsetPanel size="sm">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-4 md:flex-row md:items-stretch md:gap-0">
          <MonsterArmorClassScore resolution={resolution} unavailable={unavailable} />
          {resolution && rules ? <MonsterArmorClassBreakdown resolution={resolution} /> : null}
        </div>
        <MonsterArmorClassAdvisories
          comparisonMessages={comparisonMessages}
          dexAdvisory={dexAdvisory}
        />
      </div>
    </InsetPanel>
  )
}
