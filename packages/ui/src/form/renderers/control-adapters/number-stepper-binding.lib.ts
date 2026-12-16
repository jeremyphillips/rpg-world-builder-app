/** Stepper binding: numeric value vs control-empty (unbound) presentation. */
export function resolveNumberStepperBinding(
  fieldValue: unknown,
  config: { defaultValue?: number; min?: number },
): { value: number; unbound: boolean } {
  if (typeof fieldValue === 'number') return { value: fieldValue, unbound: false }
  if (config.defaultValue !== undefined) {
    return { value: config.defaultValue ?? config.min ?? 0, unbound: false }
  }
  return { value: 0, unbound: true }
}
