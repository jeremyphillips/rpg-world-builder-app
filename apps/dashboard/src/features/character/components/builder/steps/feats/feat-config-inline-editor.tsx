import { useEffect, useMemo, useState, type ReactNode } from 'react'

import {
  ABILITY_IDS,
  getAbilityLabel,
  type Ability,
  type Feat,
  type FeatPickConfiguration,
  type MAGIC_INITIATE_SPELL_LIST_SLUGS,
} from '@rpg/contracts'
import { Button, Text } from '@rpg/ui'

import { FeatAbilitySelect } from './feat-ability-select'
import type { FeatInlineEditorContinueActions } from './feat-inline-editor-continue.types'

type FeatPickMagicInitiateConfiguration = Extract<FeatPickConfiguration, { kind: 'magicInitiate' }>
type FeatPickGrapplerConfiguration = Extract<FeatPickConfiguration, { kind: 'grappler' }>
type FeatPickEpicBoonConfiguration = Extract<FeatPickConfiguration, { kind: 'epicBoon' }>

export type FeatConfigInlineEditorProps = {
  feat: Feat
  committed?: FeatPickConfiguration
  onApply: (configuration: FeatPickConfiguration) => void
  onCancel: () => void
  onBindContinueActions?: (actions: FeatInlineEditorContinueActions | null) => void
}

export function FeatConfigInlineEditor({
  feat,
  committed,
  onApply,
  onCancel,
  onBindContinueActions,
}: FeatConfigInlineEditorProps) {
  const creation = feat.creation
  if (!creation || creation.kind === 'skilled' || creation.kind === 'abilityScoreImprovement') {
    return null
  }

  if (creation.kind === 'magicInitiate') {
    return (
      <MagicInitiateEditor
        committed={committed?.kind === 'magicInitiate' ? committed : undefined}
        lists={creation.spellLists}
        onApply={onApply}
        onCancel={onCancel}
        onBindContinueActions={onBindContinueActions}
      />
    )
  }

  if (creation.kind === 'grappler') {
    return (
      <GrapplerEditor
        committed={committed?.kind === 'grappler' ? committed : undefined}
        onApply={onApply}
        onCancel={onCancel}
        onBindContinueActions={onBindContinueActions}
      />
    )
  }

  if (creation.kind === 'epicBoon') {
    return (
      <EpicBoonEditor
        committed={committed?.kind === 'epicBoon' ? committed : undefined}
        targets={creation.targetAbilities}
        onApply={onApply}
        onCancel={onCancel}
        onBindContinueActions={onBindContinueActions}
      />
    )
  }

  return null
}

function MagicInitiateEditor({
  committed,
  lists,
  onApply,
  onCancel,
  onBindContinueActions,
}: {
  committed?: FeatPickMagicInitiateConfiguration
  lists: readonly (typeof MAGIC_INITIATE_SPELL_LIST_SLUGS)[number][]
  onApply: (configuration: FeatPickConfiguration) => void
  onCancel: () => void
  onBindContinueActions?: (actions: FeatInlineEditorContinueActions | null) => void
}) {
  const [list, setList] = useState(committed?.list ?? lists[0] ?? 'wizard')
  const [castingAbility, setCastingAbility] = useState<Ability>(committed?.castingAbility ?? 'int')

  const listOptions = useMemo(() => lists.map((entry) => ({ value: entry, label: entry })), [lists])
  const abilityOptions = useMemo(
    () => ABILITY_IDS.map((ability) => ({ value: ability, label: getAbilityLabel(ability) })),
    [],
  )

  const pendingConfiguration = useMemo(
    (): FeatPickMagicInitiateConfiguration => ({
      kind: 'magicInitiate',
      list,
      castingAbility,
    }),
    [castingAbility, list],
  )

  useBindConfigurationContinueActions({
    onBindContinueActions,
    pendingConfiguration,
    onApply,
    focusInvalid: () => {
      document.querySelector<HTMLElement>('[aria-label="Spell list"]')?.focus()
    },
  })

  return (
    <EditorChrome onApply={() => onApply(pendingConfiguration)} onCancel={onCancel}>
      <FeatAbilitySelect
        aria-label="Spell list"
        value={list}
        options={listOptions}
        onValueChange={(value) => setList(value as typeof list)}
      />
      <FeatAbilitySelect
        aria-label="Casting ability"
        value={castingAbility}
        options={abilityOptions}
        onValueChange={(value) => setCastingAbility(value as Ability)}
      />
      <Text variant="caption">Choose spells on the Spells step after applying.</Text>
    </EditorChrome>
  )
}

function GrapplerEditor({
  committed,
  onApply,
  onCancel,
  onBindContinueActions,
}: {
  committed?: FeatPickGrapplerConfiguration
  onApply: (configuration: FeatPickConfiguration) => void
  onCancel: () => void
  onBindContinueActions?: (actions: FeatInlineEditorContinueActions | null) => void
}) {
  const [ability, setAbility] = useState<'str' | 'dex'>(committed?.ability ?? 'str')
  const options = [
    { value: 'str', label: getAbilityLabel('str') },
    { value: 'dex', label: getAbilityLabel('dex') },
  ]

  const pendingConfiguration = useMemo(
    (): FeatPickGrapplerConfiguration => ({ kind: 'grappler', ability }),
    [ability],
  )

  useBindConfigurationContinueActions({
    onBindContinueActions,
    pendingConfiguration,
    onApply,
    focusInvalid: () => {
      document.querySelector<HTMLElement>('[aria-label="Grappler ability increase"]')?.focus()
    },
  })

  return (
    <EditorChrome onApply={() => onApply(pendingConfiguration)} onCancel={onCancel}>
      <FeatAbilitySelect
        aria-label="Grappler ability increase"
        value={ability}
        options={options}
        onValueChange={(value) => setAbility(value as 'str' | 'dex')}
      />
    </EditorChrome>
  )
}

function EpicBoonEditor({
  committed,
  targets,
  onApply,
  onCancel,
  onBindContinueActions,
}: {
  committed?: FeatPickEpicBoonConfiguration
  targets: readonly Ability[]
  onApply: (configuration: FeatPickConfiguration) => void
  onCancel: () => void
  onBindContinueActions?: (actions: FeatInlineEditorContinueActions | null) => void
}) {
  const [ability, setAbility] = useState<Ability>(committed?.ability ?? targets[0] ?? 'str')
  const options = useMemo(
    () => targets.map((entry) => ({ value: entry, label: getAbilityLabel(entry) })),
    [targets],
  )

  const pendingConfiguration = useMemo(
    (): FeatPickEpicBoonConfiguration => ({ kind: 'epicBoon', ability }),
    [ability],
  )

  useBindConfigurationContinueActions({
    onBindContinueActions,
    pendingConfiguration,
    onApply,
    focusInvalid: () => {
      document.querySelector<HTMLElement>('[aria-label="Epic Boon ability increase"]')?.focus()
    },
  })

  return (
    <EditorChrome onApply={() => onApply(pendingConfiguration)} onCancel={onCancel}>
      <FeatAbilitySelect
        aria-label="Epic Boon ability increase"
        value={ability}
        options={options}
        onValueChange={(value) => setAbility(value as Ability)}
      />
    </EditorChrome>
  )
}

function useBindConfigurationContinueActions({
  onBindContinueActions,
  pendingConfiguration,
  onApply,
  focusInvalid,
}: {
  onBindContinueActions?: (actions: FeatInlineEditorContinueActions | null) => void
  pendingConfiguration: FeatPickConfiguration
  onApply: (configuration: FeatPickConfiguration) => void
  focusInvalid: () => void
}) {
  useEffect(() => {
    if (!onBindContinueActions) return
    onBindContinueActions({
      tryApply: () => {
        onApply(pendingConfiguration)
        return true
      },
      focusInvalid,
    })
    return () => onBindContinueActions(null)
  }, [focusInvalid, onApply, onBindContinueActions, pendingConfiguration])
}

function EditorChrome({
  children,
  onApply,
  onCancel,
}: {
  children: ReactNode
  onApply: () => void
  onCancel: () => void
}) {
  return (
    <div className="space-y-3 rounded-md border border-border-subtle p-4">
      {children}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="button" variant="primary" onClick={onApply}>
          Apply
        </Button>
      </div>
    </div>
  )
}
