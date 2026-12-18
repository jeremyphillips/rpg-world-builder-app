import type { CreateMonsterInput, Monster } from '@rpg/contracts'
import { getFormSessionBaseline, readFormValuePath, type FormValueSync } from '@rpg/ui/form'

import {
  contentFormFields,
  type ContentFormDef,
} from '../../../lib/forms/registry/content-form-registry'
import {
  movementRowsIncludeFly,
  type MovementRowDraftFormValues,
} from '../../../lib/forms/fields/content-movement-form-fields'
import { managedMediaFormDefFields } from '../../../lib/forms/registry/managed-media-form-def.lib'
import { nameField } from '../../../lib/forms/fields/content-identity-form-fields'
import { monstersQueryKey, useMonsters, useMonstersListResult } from '../../hooks/use-monsters'
import { buildMonsterTabs } from './monster-form-fields'
import { MONSTER_FORM_TAB } from './monster-form-view'
import { buildMonsterPreviewIdentity, buildMonsterPreviewSections } from './monster-form-preview'
import { buildMonsterActionRequirementValueSyncs } from '../actions/requirements/monster-action-resolution-requirement-form-sync'
import { buildMonsterSaveDcSourceValueSyncs } from '../actions/save/monster-save-dc-source-form-sync'
import { buildMonsterSaveSelectionModeValueSyncs } from '../actions/save/monster-save-selection-mode-form-sync'
import { buildMultiattackReplacementValueSyncs } from '../actions/multiattack/monster-multiattack-replacement-form-sync'
import { buildMultiattackUseRepetitionValueSyncs } from '../actions/multiattack/monster-multiattack-use-repetition-form-sync'
import { buildMonsterHitPointsFormValueSyncs } from '../statistics/monster-hit-points-form.lib'
import { buildMonsterLairFormValueSyncs } from '../statistics/monster-lair-form-value-sync'
import { resolveMonsterFormSchema } from './monster-form-schema'
import { normalizeMonsterFormValues } from './normalize-monster-form-values'
import { serializeContentFormInput } from '../../../lib/forms/registry/content-form-serialize-input.lib'
import { buildIdentityPreparedWrite } from '../../../lib/forms/shells/submit/pipeline/content-prepared-write.types'
import type { PrepareSerializedContentFormWriteInput } from '../../../lib/forms/shells/submit/pipeline/prepare-serialized-content-form-write.lib'
import {
  baselineFromEntity,
  buildMonsterInput,
  buildMonsterPreparedWrite,
  monsterToFormValues,
  resolveMonsterCreateDefaultValues,
  type MonsterFormValues,
} from './monster-form-values'
import type { ContentFormInputCtx } from '../../../lib/forms/registry/content-form-registry'

const monsterMediaFields = managedMediaFormDefFields('monsters') as {
  supportsManagedMedia: true
  mediaDomain: 'monster'
}

function buildMonsterFormValueSyncs(): FormValueSync[] {
  return [
    {
      dependsOn: ['movement'],
      apply: (values, changedKeys) => {
        if (!changedKeys.includes('movement')) return undefined
        const movement = values.movement as MovementRowDraftFormValues[] | undefined
        if (!movementRowsIncludeFly(movement) && values.hover !== undefined) {
          return { hover: undefined }
        }
        return undefined
      },
    },
    {
      dependsOn: ['challengeRating'],
      apply: (values, changedKeys) => {
        if (!changedKeys.includes('challengeRating')) return undefined
        if (values.challengeRating !== '0' && values.experiencePointsOverride !== undefined) {
          return { experiencePointsOverride: undefined }
        }
        return undefined
      },
    },
    ...buildMonsterHitPointsFormValueSyncs(),
    ...buildMonsterActionRequirementValueSyncs(),
    ...buildMonsterSaveSelectionModeValueSyncs(),
    ...buildMonsterSaveDcSourceValueSyncs(),
    ...buildMultiattackReplacementValueSyncs(),
    ...buildMultiattackUseRepetitionValueSyncs(),
    ...buildMonsterLairFormValueSyncs(),
  ]
}

export const monsterFormDef: ContentFormDef<Monster, MonsterFormValues, CreateMonsterInput> & {
  routeKey: 'monsters'
} = {
  routeKey: 'monsters',
  armorClassRulesSensitive: true,
  ...monsterMediaFields,
  schema: resolveMonsterFormSchema({}, 'publish') as unknown as ContentFormDef<
    Monster,
    MonsterFormValues,
    CreateMonsterInput
  >['schema'],
  draftSchema: resolveMonsterFormSchema({}, 'draft') as unknown as ContentFormDef<
    Monster,
    MonsterFormValues,
    CreateMonsterInput
  >['draftSchema'],
  resolveSchema: resolveMonsterFormSchema,
  nameField,
  resolveCreateDefaultValues: resolveMonsterCreateDefaultValues,
  createDefaultValues: resolveMonsterCreateDefaultValues(),
  buildTabs: buildMonsterTabs,
  buildFields: (ctx) => contentFormFields(monsterFormDef, ctx),
  valueSyncs: buildMonsterFormValueSyncs,
  overlayParticipantId: 'monsters',
  customization: {
    pathOwners: {
      name: MONSTER_FORM_TAB.identity,
      media: MONSTER_FORM_TAB.identity,
    },
  },
  toFormValues: monsterToFormValues,
  enrichEditLayoutCtx: (ctx, entity) => ({
    ...ctx,
    creatureSizesSeedIds: entity.sizes,
  }),
  toInput: (values, ctx, validationIntent = 'publish') =>
    buildMonsterInput(values, ctx, validationIntent),
  serializePreparedWrite: (input: PrepareSerializedContentFormWriteInput<MonsterFormValues>) => {
    const entity = input.inputCtx?.entity as { catalogLayer?: string } | undefined
    if (input.operation === 'update' && entity?.catalogLayer === 'system') {
      // Overlay intent envelope: provenance stays identity until intent paths map to form owners.
      return buildIdentityPreparedWrite(
        serializeContentFormInput(
          monsterFormDef,
          input.values,
          input.inputCtx as ContentFormInputCtx<Monster> | undefined,
          input.validationIntent,
          {
            operation: input.operation,
            rulesetId: input.rulesetId,
            baselineMedia:
              input.serializeOptions?.baselineMedia ??
              readFormValuePath(
                getFormSessionBaseline(input.form.control)?.baseline ??
                  input.form.formState.defaultValues,
                'media',
              ),
            ...input.serializeOptions,
          },
        ),
      )
    }
    return buildMonsterPreparedWrite(
      input.values,
      input.inputCtx as ContentFormInputCtx<Monster> | undefined,
      input.validationIntent,
    )
  },
  normalizeOverlayBody: (values, ctx, validationIntent = 'publish') =>
    normalizeMonsterFormValues(values, {
      baseline: baselineFromEntity(ctx?.entity),
      intent: validationIntent,
      mode: 'update',
      armorClassRules: ctx?.armorClassRules,
    }) as Record<string, unknown>,
  useListQuery: useMonsters,
  useListQueryResult: useMonstersListResult,
  queryKey: monstersQueryKey,
  preview: {
    buildIdentity: buildMonsterPreviewIdentity,
    buildSections: buildMonsterPreviewSections,
  },
}
