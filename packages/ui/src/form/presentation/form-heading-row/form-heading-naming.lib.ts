/** Explicit fieldset / group naming — no class-token inference. */
export type FormFieldsetNaming = 'visible' | 'srOnly' | 'anonymous'

export function resolveFieldsetNamingFromVisibility(options: {
  labelVisibility?: 'visible' | 'srOnly'
  omitLegend?: boolean
}): FormFieldsetNaming {
  if (options.omitLegend) return 'anonymous'
  return options.labelVisibility === 'srOnly' ? 'srOnly' : 'visible'
}
