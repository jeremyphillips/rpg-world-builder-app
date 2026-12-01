import type { z } from 'zod'

import type { AreaGeometry } from '../../../primitives/area-geometry'
import { traitPresetSaveBodyPublishSchema } from '../../creature/trait-preset-save-body-schema'
import type { EffectResolution, ResolutionTarget } from './schema'
import type { ResolutionTargetRequirement } from './target-requirements'
import { isFixedAreaSaveFamily } from './fixed-area-save-family'

const SAVE_TARGETING_BINDING = Symbol('SaveTargetingBinding')

type SaveTargetingAreaMode = 'segmented' | 'areaFromSelf'
type SaveTargetingPrefix = 'resolution' | 'save'
type SaveTargetingSubjectNoun = 'monster' | 'creature'

type TraitSavePublish = z.infer<typeof traitPresetSaveBodyPublishSchema>
type MonsterSavePublish = EffectResolution

type _TraitAreaPath = TraitSavePublish['areaOfEffect']
type _TraitOccupantPath = TraitSavePublish['occupantRequirements']
type _MonsterSelectionPath = MonsterSavePublish['selectionMode']
type _MonsterAreaPath = MonsterSavePublish['areaOfEffect']
type _MonsterTargetPath = MonsterSavePublish['target']
type _MonsterOccupantPath = MonsterSavePublish['occupantRequirements']
type _MonsterTargetRequirementsPath = ResolutionTarget['requirements']

type _AssertTraitArea = _TraitAreaPath extends AreaGeometry ? true : ['trait area path mismatch']
type _AssertTraitOccupant = _TraitOccupantPath extends
  | readonly ResolutionTargetRequirement[]
  | undefined
  ? true
  : ['trait occupant path mismatch']
type _AssertMonsterPaths = [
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
  : ['monster save path mismatch']

const _traitAreaGuard: _AssertTraitArea = true
const _traitOccupantGuard: _AssertTraitOccupant = true
const _monsterPathGuard: _AssertMonsterPaths = true
void _traitAreaGuard
void _traitOccupantGuard
void _monsterPathGuard

const TRAIT_SAVE_SCHEMA_PATHS = ['areaOfEffect', 'occupantRequirements'] as const

const MONSTER_SAVE_SCHEMA_PATHS = [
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

  static createTraitAreaFromSelf(): SaveTargetingBinding {
    return new SaveTargetingBinding({
      prefix: 'save',
      areaMode: 'areaFromSelf',
      subjectNoun: 'creature',
      schemaPaths: TRAIT_SAVE_SCHEMA_PATHS,
      requirementPaths: ['save.occupantRequirements'],
      areaShapeHint: 'Area measured from the creature.',
    })
  }

  static createMonster({
    areaMode,
    prefix,
  }: {
    areaMode: SaveTargetingAreaMode
    prefix: 'resolution'
  }): SaveTargetingBinding {
    const requirementPaths =
      areaMode === 'areaFromSelf'
        ? (['resolution.occupantRequirements'] as const)
        : (['resolution.target.requirements', 'resolution.occupantRequirements'] as const)
    return new SaveTargetingBinding({
      prefix,
      areaMode,
      subjectNoun: 'monster',
      schemaPaths: MONSTER_SAVE_SCHEMA_PATHS,
      requirementPaths,
      areaShapeHint: 'Area measured from the monster.',
    })
  }
}

export function monsterSaveTargetingBinding({
  familyId,
}: {
  familyId: string | undefined
}): SaveTargetingBinding {
  const areaMode = isFixedAreaSaveFamily(familyId) ? 'areaFromSelf' : 'segmented'
  return SaveTargetingBinding.createMonster({ areaMode, prefix: 'resolution' })
}

export function traitPresetSaveTargetingBinding(): SaveTargetingBinding {
  return SaveTargetingBinding.createTraitAreaFromSelf()
}
