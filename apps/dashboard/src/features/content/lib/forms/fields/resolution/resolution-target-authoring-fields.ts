import {
  CREATURE_SIZES,
  DEFAULT_RESOLUTION_TARGET,
  EFFECT_CONDITION_IDS,
  MEASURED_RANGE_FEET,
  RESOLUTION_TARGET_COUNT_KINDS,
  RESOLUTION_TARGET_KINDS,
  formatAreaOccupantCreaturePhrase,
  formatResolutionRequirementRowTitle,
  formatResolutionTargetFromParts,
  getCreatureSizeLabel,
  getEffectConditionLabel,
  getTermSentenceForm,
  getResolutionTargetKindNoun,
  RESOLUTION_TARGET_COUNT_KIND_ENTRIES,
  resolutionTargetCountInlineSelectOptions,
  readRequirementCompatibilityInput,
  resolveRequirementAddMenuDisabledNote,
  type ResolutionTarget,
  type ResolutionTargetKind,
  type ResolutionTargetProximity,
} from '@rpg/contracts'
import {
  combineFieldVisibilityAll,
  type ArrayAddMenuConfig,
  type ArrayAddMenuPresentationMap,
  type ArrayConfig,
  type FieldChrome,
  type FieldOption,
  type FieldSeparator,
  type FieldVisibility,
  type FormItem,
  type InlineSentenceFieldConfig,
  type OptionalDisclosureConfig,
} from '@rpg/ui/form'

const REQUIREMENT_STAT_BLOCK_HINT = 'Optional restrictions on who can be targeted.'

export type ResolutionRequirementsAuthoringOptions = {
  label?: string
  /** Pass `false` to omit the array legend hint. */
  hint?: string | false
  addRowLabel?: string
  fieldChrome?: FieldChrome
  /** Anonymous array inside an optional-disclosure group shell. */
  anonymousArray?: boolean
  optionalDisclosure?: Pick<
    OptionalDisclosureConfig,
    'addLabel' | 'removeLabel' | 'confirmBeforeClear'
  >
  trailingSeparator?: FieldSeparator
}
const TARGET_DEFAULT_COUNT = DEFAULT_RESOLUTION_TARGET.count
const TARGET_DEFAULT_KIND = DEFAULT_RESOLUTION_TARGET.kind
const TARGET_DEFAULT_DISTANCE_FT = DEFAULT_RESOLUTION_TARGET.proximity.distance.value
const TARGET_DEFAULT_PROXIMITY_KIND = DEFAULT_RESOLUTION_TARGET.proximity.kind

const TARGET_COUNT_KIND_PLACEHOLDER = getTermSentenceForm(
  RESOLUTION_TARGET_COUNT_KIND_ENTRIES.exact,
  1,
)
const TARGET_COUNT_PLACEHOLDER =
  resolutionTargetCountInlineSelectOptions().find((option) => option.value === TARGET_DEFAULT_COUNT)
    ?.label ?? 'one'
const TARGET_KIND_PLACEHOLDER = getResolutionTargetKindNoun(TARGET_DEFAULT_KIND)
const TARGET_DISTANCE_PLACEHOLDER = String(TARGET_DEFAULT_DISTANCE_FT)

const RESOLUTION_REQUIREMENT_EDITABLE_KINDS = new Set([
  'size',
  'creature-type',
  'condition',
  'any-of',
  'written',
])

/** Rows without fields (sight, willing) stay summary-only — no disclosure caret. */
export function resolveResolutionRequirementCollapsible(values: Record<string, unknown>): boolean {
  const kind = values.kind
  return typeof kind === 'string' && RESOLUTION_REQUIREMENT_EDITABLE_KINDS.has(kind)
}
const WRITTEN_CLAUSE_HINT = 'A full clause, such as "that is a demon."'

const SIZE_COMPARISON_OPTIONS = [
  { value: 'or-smaller', label: 'or smaller' },
  { value: 'or-larger', label: 'or larger' },
  { value: 'only', label: 'only' },
] as const

function sizeRequirementRow(sizeOptions: readonly FieldOption[]): FormItem {
  return {
    kind: 'row',
    heading: { label: 'Eligible sizes' },
    visibility: whenKind('size'),
    spacing: 'compact',
    fields: [
      {
        type: 'select',
        name: 'bound',
        label: 'Size',
        labelVisibility: 'srOnly',
        placeholder: 'Choose a size...',
        options: [...sizeOptions],
        width: 'auto',
      },
      {
        type: 'select',
        name: 'comparison',
        label: 'Size limit',
        labelVisibility: 'srOnly',
        defaultValue: 'or-smaller',
        options: [...SIZE_COMPARISON_OPTIONS],
        width: 'auto',
      },
    ],
  }
}

function whenKind(kind: string): FieldVisibility {
  return {
    dependsOn: ['kind'],
    visibleWhen: (values) => values.kind === kind,
  }
}

function whenConditionRequirementFamily(): FieldVisibility {
  return {
    dependsOn: ['kind'],
    visibleWhen: (values) => values.kind === 'condition' || values.kind === 'any-of',
  }
}

function whenConditionAllowsWillingAlternative(): FieldVisibility {
  return {
    dependsOn: ['kind', 'presence'],
    visibleWhen: (values) =>
      values.kind === 'any-of' || (values.kind === 'condition' && values.presence !== 'lacks'),
  }
}

function applyFieldVisibility<T extends { visibility?: FieldVisibility }>(
  item: T,
  visibility?: FieldVisibility,
): T {
  if (!visibility) return item
  if (!item.visibility) return { ...item, visibility }
  return { ...item, visibility: combineFieldVisibilityAll(item.visibility, visibility) }
}

function requirementKind(item: unknown): string | undefined {
  if (!item || typeof item !== 'object') return undefined
  const kind = (item as { kind?: unknown }).kind
  return typeof kind === 'string' ? kind : undefined
}

function hasRequirementKind(items: unknown[], kinds: readonly string[]): boolean {
  return items.some((item) => {
    const kind = requirementKind(item)
    return kind !== undefined && kinds.includes(kind)
  })
}

function creatureTypeLabelFor(options: readonly FieldOption[]): (id: string) => string {
  const labels = new Map(options.map((option) => [String(option.value), option.label]))
  return (id) => labels.get(id) ?? id
}

/** Chip or row title for one requirement — incomplete type label or configured copy. */
export function formatResolutionRequirementSummary(
  row: unknown,
  creatureTypeLabel: (id: string) => string,
): string {
  return formatResolutionRequirementRowTitle(row, { creatureTypeLabel })
}

function menuItem(
  id: string,
  label: string,
  searchTerms: readonly string[],
  appendDefaults: Record<string, unknown>,
  blockedBy: readonly string[],
) {
  return {
    id,
    label,
    searchTerms,
    appendDefaults,
    duplicatePolicy: 'block' as const,
    isDuplicate: (items: unknown[]) => hasRequirementKind(items, blockedBy),
  }
}

/** Natural-language add menu. Adding a row does not fill in a placeholder value. */
export function buildResolutionRequirementAddMenu(): ArrayAddMenuConfig {
  return {
    groups: [{ id: 'requirement', label: 'Requirement' }],
    enableSearch: true,
    searchNoun: { singular: 'requirement', plural: 'requirements' },
    items: [
      menuItem(
        'sight-actor',
        'You can see it',
        ['sight', 'see', 'dominate', 'dominate mind'],
        { kind: 'sight', who: 'actor' },
        ['sight'],
      ),
      menuItem(
        'sight-target',
        'It can see you',
        ['sight', 'see', 'visage', 'horrific'],
        { kind: 'sight', who: 'target' },
        ['sight'],
      ),
      menuItem(
        'sight-both',
        'You and the target can see each other',
        ['sight', 'see', 'mutual'],
        { kind: 'sight', who: 'both' },
        ['sight'],
      ),
      menuItem(
        'size',
        'Creature size',
        ['size', 'large', 'smaller', 'constrict'],
        { kind: 'size', comparison: 'or-smaller' },
        ['size'],
      ),
      menuItem(
        'creature-type',
        'Creature type',
        ['type', 'humanoid', 'undead', 'possession'],
        { kind: 'creature-type', mode: 'include' },
        ['creature-type'],
      ),
      menuItem(
        'condition',
        'Condition',
        ['condition', 'prone', 'trample', 'has'],
        { kind: 'condition', presence: 'has' },
        ['condition', 'any-of'],
      ),
      menuItem('willing', 'Willing', ['willing'], { kind: 'willing' }, ['willing', 'any-of']),
      menuItem(
        'written',
        'Custom requirement',
        ['written', 'custom', 'demon', 'clause'],
        { kind: 'written' },
        ['written'],
      ),
    ],
  }
}

/** Parent-relative sibling of the requirements array — resolves to `{prefix}.kind`. */
const REQUIREMENT_TARGET_KIND_DEPENDS_ON = '../kind' as const

function resolveTargetKindFromWatched(
  watched: Record<string, unknown>,
  dependsOnKey: string | undefined,
  fixedTargetKind: ResolutionTargetKind | undefined,
): ResolutionTargetKind | undefined {
  if (fixedTargetKind) return fixedTargetKind
  if (!dependsOnKey) return undefined
  const kind = watched[dependsOnKey]
  if (kind === 'creature' || kind === 'object' || kind === 'creature-or-object') {
    return kind
  }
  return undefined
}

function attachRequirementMenuPresentation(
  menu: ArrayAddMenuConfig,
  options: {
    watchTargetKind?: boolean
    fixedTargetKind?: ResolutionTargetKind
  },
): ArrayAddMenuConfig {
  const dependsOnKey = options.watchTargetKind ? REQUIREMENT_TARGET_KIND_DEPENDS_ON : undefined
  const contextDependsOn = dependsOnKey ? [dependsOnKey] : []
  return {
    ...menu,
    contextDependsOn,
    presentationWhen: (watched, items) => {
      const targetKind = resolveTargetKindFromWatched(
        watched,
        dependsOnKey,
        options.fixedTargetKind,
      )
      const presentation: ArrayAddMenuPresentationMap = {}
      for (const item of menu.items) {
        const appendInput = readRequirementCompatibilityInput(item.appendDefaults)
        if (!appendInput) continue
        const note = resolveRequirementAddMenuDisabledNote({
          existingRows: items,
          appendInput,
          targetKind,
          duplicateBlocked: false,
        })
        if (note) {
          presentation[item.id] = { disabled: true, note }
        }
      }
      return presentation
    },
  }
}

function readProximity(value: unknown, distance: unknown): ResolutionTargetProximity | undefined {
  if (value === 'touch') return { kind: 'touch' }
  const measured =
    typeof distance === 'number' && Number.isInteger(distance) && distance > 0
      ? { value: distance, unit: 'ft' as const }
      : undefined
  if (value === 'reach') return measured ? { kind: 'reach', distance: measured } : { kind: 'reach' }
  if (value === 'distance' && measured) return { kind: 'distance', distance: measured }
  return undefined
}

/** Live stat-block sentence for the target fields. Incomplete targets return nothing. */
export function formatResolutionTargetAuthoringPreview(
  values: Record<string, unknown>,
  prefix: string,
  creatureTypeOptions: readonly FieldOption[] = [],
): string | undefined {
  const count = values[`${prefix}.count`]
  const kind = values[`${prefix}.kind`]
  if (typeof count !== 'number' || !Number.isInteger(count) || count < 1) return undefined
  if (kind !== 'creature' && kind !== 'object' && kind !== 'creature-or-object') return undefined
  const proximity = readProximity(
    values[`${prefix}.proximity.kind`],
    values[`${prefix}.proximity.distance.value`],
  )
  if (!proximity) return undefined
  const countKind = values[`${prefix}.countKind`]
  const requirements = values[`${prefix}.requirements`]
  const target: ResolutionTarget = {
    count,
    kind: kind as ResolutionTargetKind,
    proximity,
    ...(countKind === 'exact' || countKind === 'up-to' ? { countKind } : {}),
    ...(Array.isArray(requirements)
      ? { requirements: requirements as ResolutionTarget['requirements'] }
      : {}),
  }
  return formatResolutionTargetFromParts(target, {
    creatureTypeLabel: creatureTypeLabelFor(creatureTypeOptions),
  })
}

function whenTargetProximityKind(prefix: string, kind: string): FieldVisibility {
  return {
    dependsOn: [`${prefix}.proximity.kind`],
    visibleWhen: (values) => values[`${prefix}.proximity.kind`] === kind,
  }
}

function targetSentenceField(
  prefix: string,
  creatureTypeOptions: readonly FieldOption[],
  options?: { visibility?: FieldVisibility; sentenceStyle?: 'monster' | 'spell' },
): InlineSentenceFieldConfig {
  const sentenceStyle = options?.sentenceStyle ?? 'monster'
  const touchSegment =
    sentenceStyle === 'spell'
      ? ([
          {
            kind: 'text' as const,
            value: 'you touch',
            tone: 'prose' as const,
            visibility: whenTargetProximityKind(prefix, 'touch'),
          },
        ] as const)
      : []
  const reachSegment =
    sentenceStyle === 'spell'
      ? ([
          {
            kind: 'text' as const,
            value: 'within your reach',
            tone: 'prose' as const,
            visibility: whenTargetProximityKind(prefix, 'reach'),
          },
        ] as const)
      : []
  const distanceLead =
    sentenceStyle === 'spell'
      ? ({
          kind: 'text' as const,
          value: 'within',
          tone: 'prose' as const,
          visibility: whenTargetProximityKind(prefix, 'distance'),
        } as const)
      : { kind: 'text' as const, value: 'within', tone: 'prose' as const }
  const distancePairVisibility =
    sentenceStyle === 'spell' ? whenTargetProximityKind(prefix, 'distance') : options?.visibility

  const field: InlineSentenceFieldConfig = {
    type: 'inlineSentence',
    name: `_${prefix.replaceAll('.', '_')}_sentence`,
    label: 'Target',
    labelVisibility: 'srOnly',
    segments: [
      {
        kind: 'select',
        name: `${prefix}.countKind`,
        options: RESOLUTION_TARGET_COUNT_KINDS.map((countKind) => ({
          value: countKind,
          label: getTermSentenceForm(RESOLUTION_TARGET_COUNT_KIND_ENTRIES[countKind], 1),
        })),
        ariaLabel: 'Count limit',
        width: 'sm',
        defaultValue: 'exact',
        placeholder: TARGET_COUNT_KIND_PLACEHOLDER,
      },
      {
        kind: 'select',
        name: `${prefix}.count`,
        options: resolutionTargetCountInlineSelectOptions().map((option) => ({
          value: String(option.value),
          label: option.label,
        })),
        ariaLabel: 'Count',
        width: 'sm',
        defaultValue: String(TARGET_DEFAULT_COUNT),
        placeholder: TARGET_COUNT_PLACEHOLDER,
      },
      {
        kind: 'select',
        name: `${prefix}.kind`,
        options: RESOLUTION_TARGET_KINDS.map((kind) => ({
          value: kind,
          label: getResolutionTargetKindNoun(kind),
        })),
        ariaLabel: 'Target kind',
        width: 'auto',
        defaultValue: TARGET_DEFAULT_KIND,
        placeholder: TARGET_KIND_PLACEHOLDER,
      },
      ...touchSegment,
      ...reachSegment,
      distanceLead,
      {
        kind: 'joinedPair',
        ariaLabel: 'Distance',
        ...(distancePairVisibility ? { visibility: distancePairVisibility } : {}),
        start: {
          kind: 'select',
          name: `${prefix}.proximity.distance.value`,
          options: MEASURED_RANGE_FEET.map((feet) => ({ value: feet, label: String(feet) })),
          digits: 3,
          allowCustom: true,
          ariaLabel: 'Distance',
          defaultValue: TARGET_DEFAULT_DISTANCE_FT,
          placeholder: TARGET_DISTANCE_PLACEHOLDER,
        },
        end: { kind: 'label', text: 'ft.', ariaLabel: 'Distance unit' },
      },
    ],
    derivedMeta: {
      dependsOn: [
        `${prefix}.count`,
        `${prefix}.countKind`,
        `${prefix}.kind`,
        `${prefix}.proximity.kind`,
        `${prefix}.proximity.distance.value`,
        `${prefix}.requirements`,
      ],
      metaWhen: (values) => {
        const sentence = formatResolutionTargetAuthoringPreview(values, prefix, creatureTypeOptions)
        if (!sentence) return undefined
        return { rows: [{ label: 'Reads as', value: sentence }] }
      },
    },
  }
  return applyFieldVisibility(field, options?.visibility)
}

/** Live preview for area-occupant requirement lists. */
export function formatResolutionOccupantAuthoringPreview(
  values: Record<string, unknown>,
  requirementsPath: string,
  creatureTypeOptions: readonly FieldOption[] = [],
): string | undefined {
  const requirements = values[requirementsPath]
  if (!Array.isArray(requirements) || requirements.length === 0) return undefined
  const phrase = formatAreaOccupantCreaturePhrase(requirements, {
    creatureTypeLabel: creatureTypeLabelFor(creatureTypeOptions),
  })
  return `Each ${phrase} in the area`
}

function requirementsDisclosureGateName(requirementsPath: string): string {
  return `_requirementsDisclosure.${requirementsPath.replaceAll('.', '__')}`
}

function resolutionRequirementsShell(
  requirementsPath: string,
  requirementField: ArrayConfig,
  presentation: ResolutionRequirementsAuthoringOptions,
  visibility?: FieldVisibility,
): FormItem {
  const disclosure = presentation.optionalDisclosure
  if (!disclosure) return requirementField

  return {
    kind: 'group',
    name: requirementsDisclosureGateName(requirementsPath),
    heading: { label: presentation.label ?? 'Target restrictions' },
    headingScale: 'field',
    visibility,
    ...(presentation.trailingSeparator ? { separator: presentation.trailingSeparator } : {}),
    optionalDisclosure: {
      intent: 'add',
      addLabel: disclosure.addLabel,
      removeLabel: disclosure.removeLabel ?? 'Remove target restrictions',
      watchPaths: [requirementsPath],
      clearPaths: [requirementsPath],
      expandWhenPopulated: true,
      ...(disclosure.confirmBeforeClear
        ? { confirmBeforeClear: disclosure.confirmBeforeClear }
        : {}),
    },
    fields: [requirementField],
  }
}

function requirementArray(
  requirementsPath: string,
  creatureTypeOptions: readonly FieldOption[],
  visibility?: FieldVisibility,
  options?: {
    label?: string
    previewPath?: string
    hint?: string | false
    fieldChrome?: FieldChrome
    watchTargetKind?: boolean
    fixedTargetKind?: ResolutionTargetKind
    anonymousArray?: boolean
    addRowLabel?: string
  },
): ArrayConfig {
  const labelFor = creatureTypeLabelFor(creatureTypeOptions)
  const conditionOptions = EFFECT_CONDITION_IDS.map((id) => ({
    value: id,
    label: getEffectConditionLabel(id),
  }))
  const sizeOptions = CREATURE_SIZES.map((id) => ({ value: id, label: getCreatureSizeLabel(id) }))
  const field: ArrayConfig = {
    kind: 'array',
    name: requirementsPath,
    ...(options?.anonymousArray
      ? {}
      : {
          heading: {
            label: options?.label ?? 'Requirements',
            ...(options?.hint === false
              ? {}
              : { hint: options?.hint ?? REQUIREMENT_STAT_BLOCK_HINT }),
          },
        }),
    ...(options?.fieldChrome ? { fieldChrome: options.fieldChrome } : {}),
    emptyState: 'none',
    addAction: {
      label: options?.addRowLabel ?? 'Add a requirement',
      menu: attachRequirementMenuPresentation(buildResolutionRequirementAddMenu(), {
        watchTargetKind: options?.watchTargetKind,
        fixedTargetKind: options?.fixedTargetKind,
      }),
    },
    item: {
      collapsible: true,
      resolveCollapsible: resolveResolutionRequirementCollapsible,
      reorder: false,
      header: {
        fallback: (index) => `Requirement ${index + 1}`,
        primary: (values) => formatResolutionRequirementSummary(values, labelFor),
      },
    },
    fields: [
      sizeRequirementRow(sizeOptions),
      {
        type: 'select',
        name: 'mode',
        label: 'Creature types',
        width: 'sm',
        options: [
          { value: 'include', label: 'Is' },
          { value: 'exclude', label: "Isn't" },
        ],
        defaultValue: 'include',
        visibility: whenKind('creature-type'),
      },
      {
        type: 'select',
        name: 'presence',
        label: 'Target conditions',
        width: 'md',
        options: [
          { value: 'has', label: 'Has' },
          { value: 'lacks', label: "Doesn't have" },
        ],
        defaultValue: 'has',
        visibility: whenConditionRequirementFamily(),
      },
      {
        type: 'combobox',
        name: 'conditionIds',
        label: 'Conditions',
        labelVisibility: 'srOnly',
        placeholder: 'Add conditions...',
        noun: { singular: 'condition', plural: 'conditions' },
        multiple: true,
        options: conditionOptions,
        visibility: whenKind('any-of'),
      },
      {
        type: 'combobox',
        name: 'ids',
        label: 'Conditions',
        labelVisibility: 'srOnly',
        placeholder: 'Add conditions...',
        noun: { singular: 'condition', plural: 'conditions' },
        multiple: true,
        options: conditionOptions,
        visibility: whenKind('condition'),
      },
      {
        type: 'combobox',
        name: 'ids',
        label: 'Creature types',
        labelVisibility: 'srOnly',
        placeholder: 'Add types...',
        noun: { singular: 'option', plural: 'options' },
        multiple: true,
        options: [...creatureTypeOptions],
        visibility: whenKind('creature-type'),
      },
      {
        type: 'checkbox',
        name: 'willing',
        label: 'Also allow willing creatures',
        hint: 'Willing creatures qualify even without any of the selected conditions.',
        visibility: whenConditionAllowsWillingAlternative(),
      },
      {
        type: 'text',
        name: 'text',
        label: 'Clause',
        placeholder: 'that is a demon',
        hint: WRITTEN_CLAUSE_HINT,
        visibility: whenKind('written'),
      },
    ],
  }
  return applyFieldVisibility(field, visibility)
}

function resolutionRequirementItems(
  requirementsPath: string,
  creatureTypeOptions: readonly FieldOption[],
  visibility: FieldVisibility | undefined,
  arrayOptions: {
    watchTargetKind?: boolean
    fixedTargetKind?: ResolutionTargetKind
  },
  presentation?: ResolutionRequirementsAuthoringOptions,
): FormItem[] {
  const requirementField = requirementArray(requirementsPath, creatureTypeOptions, visibility, {
    label: presentation?.label,
    hint: presentation?.hint,
    fieldChrome: presentation?.fieldChrome,
    addRowLabel: presentation?.addRowLabel,
    anonymousArray: presentation?.optionalDisclosure ? true : presentation?.anonymousArray,
    watchTargetKind: arrayOptions.watchTargetKind,
    fixedTargetKind: arrayOptions.fixedTargetKind,
  })
  if (!presentation?.optionalDisclosure) {
    return [requirementField]
  }
  return [resolutionRequirementsShell(requirementsPath, requirementField, presentation, visibility)]
}

/**
 * Shared target sentence and requirement list. `prefix` is the resolution target
 * path (`resolution.target`). Creature-specific rows stay on screen when the kind
 * changes; validation reports them instead of clearing them.
 */
export function resolutionTargetAuthoringFields(options: {
  prefix: string
  creatureTypeOptions?: readonly FieldOption[]
  visibility?: FieldVisibility
  /** Spell resolution supplies its own proximity-kind select. */
  externalProximitySelect?: boolean
  /** When false, proximity kind is not authored here (monster saves use inline feet only). Default true. */
  includeProximityKindSelect?: boolean
  sentenceStyle?: 'monster' | 'spell'
  requirementsFieldChrome?: FieldChrome
  requirementsAuthoring?: ResolutionRequirementsAuthoringOptions
}): FormItem[] {
  const creatureTypeOptions = options.creatureTypeOptions ?? []
  const requirementsPath = `${options.prefix}.requirements`
  const showProximityKindSelect =
    options.includeProximityKindSelect !== false && !options.externalProximitySelect
  const proximity: FormItem = {
    type: 'select',
    name: `${options.prefix}.proximity.kind`,
    label: 'Reach or range',
    labelVisibility: 'srOnly',
    options: [
      { value: 'reach', label: 'Reach' },
      { value: 'distance', label: 'Range' },
    ],
    defaultValue: TARGET_DEFAULT_PROXIMITY_KIND,
  }
  return [
    ...(showProximityKindSelect ? [applyFieldVisibility(proximity, options.visibility)] : []),
    targetSentenceField(options.prefix, creatureTypeOptions, {
      visibility: options.visibility,
      sentenceStyle: options.sentenceStyle,
    }),
    ...resolutionRequirementItems(
      requirementsPath,
      creatureTypeOptions,
      options.visibility,
      { watchTargetKind: true },
      options.requirementsAuthoring ?? { fieldChrome: options.requirementsFieldChrome },
    ),
  ]
}

export function resolutionOccupantRequirementsFields(options: {
  requirementsPath: string
  creatureTypeOptions?: readonly FieldOption[]
  visibility?: FieldVisibility
  legend?: string
  description?: string
  hint?: string
  /** Embed only the requirement array inside an existing group. */
  fieldsOnly?: boolean
  requirementsFieldChrome?: FieldChrome
  requirementsAuthoring?: ResolutionRequirementsAuthoringOptions
}): FormItem[] {
  const creatureTypeOptions = options.creatureTypeOptions ?? []
  const legend = options.legend ?? 'Creatures in the area'
  const hint = options.hint ?? options.description ?? REQUIREMENT_STAT_BLOCK_HINT
  const presentation: ResolutionRequirementsAuthoringOptions = options.requirementsAuthoring ?? {
    label: legend,
    hint,
    fieldChrome: options.requirementsFieldChrome,
  }
  // Named group owns the subsection legend; array must stay anonymous or the
  // same label/hint render twice (group heading + array field heading).
  const wrapInNamedGroup = !options.fieldsOnly && !presentation.optionalDisclosure
  const items = resolutionRequirementItems(
    options.requirementsPath,
    creatureTypeOptions,
    options.visibility,
    { fixedTargetKind: 'creature' },
    wrapInNamedGroup ? { ...presentation, anonymousArray: true } : presentation,
  )
  if (!wrapInNamedGroup) {
    return items
  }
  const requirementField = items[0]
  if (!requirementField) return []
  return [
    {
      kind: 'group',
      heading: {
        label: presentation.label ?? legend,
        ...(presentation.hint === false ? {} : { hint: presentation.hint ?? hint }),
      },
      visibility: options.visibility,
      fields: [requirementField],
    },
  ]
}
