import type { RequirementExpression } from '../../../../content/feat/requirement-expression'
import type { Ability } from '../../../../vocab/ability'

type AbilityScores = Partial<Record<Ability, number>>

export type RequirementEvaluationContext = {
  characterLevel: number
  effectiveScores: AbilityScores
  classSlug?: string
  classLevel: number
  hasFeature: (featureId: string) => boolean
  hasSpellcastingFeature: boolean
}

export type RequirementEvaluationResult = { ok: true } | { ok: false; reason: 'failed' | 'missing' }

export function evaluateRequirementExpression(
  expression: RequirementExpression | undefined,
  context: RequirementEvaluationContext,
): RequirementEvaluationResult {
  if (expression === undefined) return { ok: true }

  switch (expression.kind) {
    case 'all': {
      for (const requirement of expression.requirements) {
        const result = evaluateRequirementExpression(requirement, context)
        if (!result.ok) return result
      }
      return { ok: true }
    }
    case 'any': {
      let sawMissing = false
      for (const requirement of expression.requirements) {
        const result = evaluateRequirementExpression(requirement, context)
        if (result.ok) return { ok: true }
        if (result.ok === false && result.reason === 'missing') sawMissing = true
      }
      return { ok: false, reason: sawMissing ? 'missing' : 'failed' }
    }
    case 'minLevel':
      return context.characterLevel >= expression.level
        ? { ok: true }
        : { ok: false, reason: 'failed' }
    case 'abilityMinimum': {
      const score = context.effectiveScores[expression.ability]
      if (score === undefined) return { ok: false, reason: 'missing' }
      return score >= expression.minimum ? { ok: true } : { ok: false, reason: 'failed' }
    }
    case 'classLevel': {
      if (!context.classSlug) return { ok: false, reason: 'missing' }
      if (context.classSlug !== expression.classSlug) {
        return { ok: false, reason: 'failed' }
      }
      const minimum = expression.minimum ?? 1
      return context.classLevel >= minimum ? { ok: true } : { ok: false, reason: 'failed' }
    }
    case 'feature':
      return context.hasFeature(expression.featureId)
        ? { ok: true }
        : { ok: false, reason: 'failed' }
    case 'spellcasting':
      return context.hasSpellcastingFeature ? { ok: true } : { ok: false, reason: 'failed' }
    default: {
      const _exhaustive: never = expression
      return _exhaustive
    }
  }
}
