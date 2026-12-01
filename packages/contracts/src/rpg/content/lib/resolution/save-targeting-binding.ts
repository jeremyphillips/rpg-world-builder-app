import type { AreaGeometry } from '../../../primitives/area-geometry'
import type { EffectResolution, ResolutionTarget } from './schema'
import type { ResolutionTargetRequirement } from './target-requirements'
import {
  getSaveMechanicalDescriptor,
  requireSaveMechanicalDescriptor,
  type SaveMechanicalDescriptor,
} from './save-mechanical-descriptor'

const SAVE_TARGETING_BINDING = Symbol('SaveTargetingBinding')

type SaveTargetingAreaMode = 'segmented' | 'areaFromSelf'
type SaveTargetingPrefix = 'resolution' | 'save'
type SaveTargetingSubjectNoun = 'monster' | 'creature'

type EnvelopeSavePublish = EffectResolution

type _MonsterSelectionPath = EnvelopeSavePublish['selectionMode']
type _MonsterAreaPath = EnvelopeSavePublish['areaOfEffect']
type _MonsterTargetPath = EnvelopeSavePublish['target']
type _MonsterOccupantPath = EnvelopeSavePublish['occupantRequirements']
type _MonsterTargetRequirementsPath = ResolutionTarget['requirements']

type _AssertEnvelopePaths = [
  _MonsterSelectionPath,
  _MonsterAreaPath,
  _MonsterTargetPath,
  _MonsterTargetRequirementsPath,
  _MonsterOccupantPath,
] extends [
  EffectResolution['selectionMode'],
  AreaGeometry | undefined,
  ResolutionTarget | undefined,
  readonly ResolutionTargetRequirement[] | undefined,
  readonly ResolutionTargetRequirement[] | undefined,
]
  ? true
  : ['envelope save path mismatch']

const _envelopePathGuard: _AssertEnvelopePaths = true
void _envelopePathGuard

const ENVELOPE_SAVE_SCHEMA_PATHS = [
  'selectionMode',
  'areaOfEffect',
  'target',
  'target.requirements',
  'occupantRequirements',
] as const

type SaveTargetingBindingConfig = {
  readonly prefix: SaveTargetingPrefix
  readonly areaMode: SaveTargetingAreaMode
  readonly subjectNoun: SaveTargetingSubjectNoun
  readonly schemaPaths: readonly string[]
  readonly requirementPaths: readonly string[]
  readonly areaShapeHint: string
}

/** Opaque nominal binding for save targeting composition — construct only via the exported factories. */
export class SaveTargetingBinding {
  readonly #nominal: typeof SAVE_TARGETING_BINDING
  readonly prefix: SaveTargetingPrefix
  readonly areaMode: SaveTargetingAreaMode
  readonly subjectNoun: SaveTargetingSubjectNoun
  readonly schemaPaths: readonly string[]
  readonly requirementPaths: readonly string[]
  readonly areaShapeHint: string

  private constructor(config: SaveTargetingBindingConfig) {
    this.#nominal = SAVE_TARGETING_BINDING
    this.prefix = config.prefix
    this.areaMode = config.areaMode
    this.subjectNoun = config.subjectNoun
    this.schemaPaths = config.schemaPaths
    this.requirementPaths = config.requirementPaths
    this.areaShapeHint = config.areaShapeHint
    void this.#nominal
  }

  static fromDescriptor(descriptor: SaveMechanicalDescriptor): SaveTargetingBinding {
    const areaMode = descriptor.targeting === 'area-from-self' ? 'areaFromSelf' : 'segmented'
    const requirementPaths =
      descriptor.bindingPrefix === 'save'
        ? (['save.occupantRequirements'] as const)
        : areaMode === 'areaFromSelf'
          ? (['resolution.occupantRequirements'] as const)
          : (['resolution.target.requirements', 'resolution.occupantRequirements'] as const)
    return new SaveTargetingBinding({
      prefix: descriptor.bindingPrefix,
      areaMode,
      subjectNoun: descriptor.subjectNoun,
      schemaPaths: ENVELOPE_SAVE_SCHEMA_PATHS,
      requirementPaths,
      areaShapeHint:
        descriptor.subjectNoun === 'creature'
          ? 'Area measured from the creature.'
          : 'Area measured from the monster.',
    })
  }
}

export function envelopeSaveTargetingBinding(
  descriptor: SaveMechanicalDescriptor,
): SaveTargetingBinding {
  return SaveTargetingBinding.fromDescriptor(descriptor)
}

export function monsterSaveTargetingBinding({
  familyId,
}: {
  familyId: string | undefined
}): SaveTargetingBinding {
  const descriptor = requireSaveMechanicalDescriptor({
    namespace: 'monster-action',
    definitionId: 'save',
    familyId,
  })
  return envelopeSaveTargetingBinding(descriptor)
}

export function deathBurstSaveTargetingBinding(): SaveTargetingBinding {
  const descriptor = requireSaveMechanicalDescriptor({
    namespace: 'creature-trait',
    definitionId: 'death-burst',
    familyId: 'death-burst',
  })
  return envelopeSaveTargetingBinding(descriptor)
}

/** @deprecated Prefer descriptor lookup via `deathBurstSaveTargetingBinding`. */
export function traitPresetSaveTargetingBinding(): SaveTargetingBinding {
  return deathBurstSaveTargetingBinding()
}

export function resolveEnvelopeSaveTargetingBinding(input: {
  namespace: 'monster-action' | 'creature-trait'
  definitionId: string
  familyId?: string
}): SaveTargetingBinding | undefined {
  const descriptor = getSaveMechanicalDescriptor(input)
  if (!descriptor || descriptor.presentation !== 'envelope') return undefined
  return envelopeSaveTargetingBinding(descriptor)
}
