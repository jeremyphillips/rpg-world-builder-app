import type { CharacterBuilderStepId } from '@rpg/contracts/rpg/character-builder'

export type BuilderStepFooterChrome = {
  continueLabel?: string
  continueDisabled?: boolean
  secondaryAction?: {
    label: string
    onClick: () => void
  }
}

const chromeByStep = new Map<CharacterBuilderStepId, BuilderStepFooterChrome>()
const listeners = new Set<() => void>()

function notifyListeners(): void {
  for (const listener of listeners) {
    listener()
  }
}

export function registerBuilderStepFooterChrome(
  stepId: CharacterBuilderStepId,
  chrome: BuilderStepFooterChrome | null,
): () => void {
  if (chrome) {
    chromeByStep.set(stepId, chrome)
  } else {
    chromeByStep.delete(stepId)
  }
  notifyListeners()
  return () => {
    chromeByStep.delete(stepId)
    notifyListeners()
  }
}

export function getBuilderStepFooterChrome(
  stepId: CharacterBuilderStepId,
): BuilderStepFooterChrome | undefined {
  return chromeByStep.get(stepId)
}

export function subscribeBuilderStepFooterChrome(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function clearBuilderStepFooterChromeForTests(): void {
  chromeByStep.clear()
  notifyListeners()
}
