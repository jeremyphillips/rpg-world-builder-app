import { useCallback, useContext, useState, createContext } from 'react'
import { isFormInstanceDiverged, useFormBodyUnsaved, type FormItem } from '@rpg/ui/form'
import type { FieldValues, UseFormReturn } from 'react-hook-form'
import type { ArmorClassRules } from '@rpg/contracts'

export function armorClassRulesSignature(rules: ArmorClassRules | undefined): string {
  return rules ? `${rules.mode}:${rules.base}` : 'none'
}

export type ArmorClassAuthoringSession = {
  sensitive: boolean
  live: ArmorClassRules | undefined
  snapshot: ArmorClassRules | undefined
  generation: number
  keptValues: FieldValues | null
  saveWithoutDirty: boolean
  adoptLive: (rules: ArmorClassRules | undefined) => void
  keepValues: (values: FieldValues, rules: ArmorClassRules | undefined) => void
}

export const ArmorClassAuthoringContext = createContext<ArmorClassAuthoringSession | null>(null)

export function useArmorClassAuthoringSession(
  sensitive: boolean,
  live: ArmorClassRules | undefined,
): ArmorClassAuthoringSession {
  const [snapshot, setSnapshot] = useState(live)
  const [generation, setGeneration] = useState(0)
  const [keptValues, setKeptValues] = useState<FieldValues | null>(null)
  const [saveWithoutDirty, setSaveWithoutDirty] = useState(false)

  const adoptLive = useCallback((rules: ArmorClassRules | undefined) => {
    setSnapshot(rules)
    setKeptValues(null)
    setSaveWithoutDirty(false)
    setGeneration((current) => current + 1)
  }, [])

  const keepValues = useCallback((values: FieldValues, rules: ArmorClassRules | undefined) => {
    setKeptValues(values)
    setSnapshot(rules)
    setSaveWithoutDirty(true)
    setGeneration((current) => current + 1)
  }, [])

  return {
    sensitive,
    live,
    snapshot: sensitive ? snapshot : live,
    generation,
    keptValues: sensitive ? keptValues : null,
    saveWithoutDirty: sensitive && saveWithoutDirty,
    adoptLive,
    keepValues,
  }
}

export function useArmorClassAuthoringSave(): { saveWithoutDirty: boolean } {
  const session = useContext(ArmorClassAuthoringContext)
  return { saveWithoutDirty: session?.saveWithoutDirty ?? false }
}

/** Clears save-without-dirty authoring when discarding coordinated edits on sensitive forms. */
export function useArmorClassAuthoringDiscard(): () => void {
  const session = useContext(ArmorClassAuthoringContext)
  return useCallback(() => {
    if (!session?.sensitive) return
    const armed =
      session.saveWithoutDirty ||
      session.keptValues != null ||
      armorClassRulesSignature(session.snapshot) !== armorClassRulesSignature(session.live)
    if (!armed) return
    session.adoptLive(session.live)
  }, [session])
}

/** Sensitive form, dirty, and the snapshotted rules no longer match the live ruleset. */
export function armorClassAuthoringIsStale(input: {
  sensitive: boolean
  isDirty: boolean
  snapshot: ArmorClassRules | undefined
  live: ArmorClassRules | undefined
}): boolean {
  if (!input.sensitive || !input.isDirty) return false
  return armorClassRulesSignature(input.snapshot) !== armorClassRulesSignature(input.live)
}

/**
 * Blocks body persist when live armor-class rules diverged from the snapshotted rules **and**
 * armor-class form paths are dirty. Overlay-only dirty (for example sizes) must not be gated.
 */
export function armorClassAuthoringBlocksBodyPersist(input: {
  sensitive: boolean
  isDirty: boolean
  snapshot: ArmorClassRules | undefined
  live: ArmorClassRules | undefined
  saveWithoutDirty: boolean
  form: UseFormReturn<FieldValues>
  armorClassItems: readonly FormItem[]
}): boolean {
  if (!input.sensitive || input.saveWithoutDirty || !input.isDirty) return false
  if (!armorClassAuthoringIsStale(input)) return false
  if (input.armorClassItems.length === 0) return false
  return isFormInstanceDiverged(input.form, { items: [...input.armorClassItems] })
}

export function useArmorClassRulesStale(): boolean {
  const session = useContext(ArmorClassAuthoringContext)
  const isDirty = useFormBodyUnsaved()
  return armorClassAuthoringIsStale({
    sensitive: session?.sensitive ?? false,
    isDirty,
    snapshot: session?.snapshot,
    live: session?.live,
  })
}
