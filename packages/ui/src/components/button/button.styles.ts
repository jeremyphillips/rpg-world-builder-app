export const UI_BUTTON_BLOCK_CLASS = 'ui-button' as const

export type ButtonAppearanceKey =
  | 'primary'
  | 'destructive'
  | 'warning'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'text'
  | 'attached'

export type ButtonLabeledSizeKey = 'xs' | 'sm' | 'md' | 'lg'
export type ButtonIconSizeKey = 'icon-xs' | 'icon-sm' | 'icon-md' | 'icon-lg'
export type ButtonSizeKey = ButtonLabeledSizeKey | ButtonIconSizeKey

export type ButtonAppearanceSpec = {
  appearance: ButtonAppearanceKey
  className: string
  useCase: string
}

export const BUTTON_APPEARANCE_SPECS: readonly ButtonAppearanceSpec[] = [
  {
    appearance: 'primary',
    className: 'ui-button--primary',
    useCase: 'Default call to action',
  },
  {
    appearance: 'destructive',
    className: 'ui-button--destructive',
    useCase: 'Irreversible or dangerous actions',
  },
  {
    appearance: 'warning',
    className: 'ui-button--warning',
    useCase: 'Proceed-with-caution emphasis',
  },
  {
    appearance: 'secondary',
    className: 'ui-button--secondary',
    useCase: 'Secondary filled actions',
  },
  {
    appearance: 'outline',
    className: 'ui-button--outline',
    useCase: 'Neutral bordered controls and triggers',
  },
  {
    appearance: 'ghost',
    className: 'ui-button--ghost',
    useCase: 'Toolbar and low-chrome icon actions',
  },
  {
    appearance: 'text',
    className: 'ui-button--text',
    useCase:
      'Inline text actions (zero inline padding; labeled md/lg use the shared 36px/40px scale, not the legacy 32px text tier)',
  },
  {
    appearance: 'attached',
    className: 'ui-button--attached',
    useCase: 'Grouped field trailing segment (inherits field height; composes with labeled sizes)',
  },
] as const

export type ButtonSizeSpec = {
  size: ButtonSizeKey
  className: string
  controlHeight: string
  useCase: string
}

export const BUTTON_SIZE_SPECS: readonly ButtonSizeSpec[] = [
  {
    size: 'xs',
    className: 'ui-button--xs',
    controlHeight: '24px',
    useCase: 'Dense micro-actions (24px)',
  },
  {
    size: 'sm',
    className: 'ui-button--sm',
    controlHeight: '32px',
    useCase: 'Toolbar and filter actions',
  },
  {
    size: 'md',
    className: 'ui-button--md',
    controlHeight: '36px',
    useCase: 'Default labeled button',
  },
  {
    size: 'lg',
    className: 'ui-button--lg',
    controlHeight: '40px',
    useCase: 'Hero or emphasis actions',
  },
  {
    size: 'icon-xs',
    className: 'ui-button--icon-xs',
    controlHeight: '24px',
    useCase: 'Smallest icon hit target',
  },
  {
    size: 'icon-sm',
    className: 'ui-button--icon-sm',
    controlHeight: '32px',
    useCase: 'Toolbar icon button (matches labeled sm)',
  },
  {
    size: 'icon-md',
    className: 'ui-button--icon-md',
    controlHeight: '36px',
    useCase: 'Standard icon button',
  },
  {
    size: 'icon-lg',
    className: 'ui-button--icon-lg',
    controlHeight: '40px',
    useCase: 'Large icon button',
  },
] as const

const BUTTON_SIZE_CLASS: Record<ButtonSizeKey, string> = Object.fromEntries(
  BUTTON_SIZE_SPECS.map((spec) => [spec.size, spec.className]),
) as Record<ButtonSizeKey, string>

const BUTTON_APPEARANCE_CLASS: Record<ButtonAppearanceKey, string> = Object.fromEntries(
  BUTTON_APPEARANCE_SPECS.map((spec) => [spec.appearance, spec.className]),
) as Record<ButtonAppearanceKey, string>

/** Default labeled tier when `size` is omitted on chrome buttons. */
export const BUTTON_DEFAULT_LABELED_SIZE: ButtonLabeledSizeKey = 'md'

/** Resolves a public `size` prop to its semantic modifier class. */
export function resolveButtonSizeClass(size: ButtonSizeKey): string {
  return BUTTON_SIZE_CLASS[size]
}

/** Resolves a public `variant` prop to its appearance modifier class. */
export function resolveButtonAppearanceClass(appearance: ButtonAppearanceKey): string {
  return BUTTON_APPEARANCE_CLASS[appearance]
}

/** twMerge group — derived from {@link BUTTON_APPEARANCE_SPECS}. */
export const UI_BUTTON_APPEARANCE_CLASSES = BUTTON_APPEARANCE_SPECS.map(
  (spec) => spec.className,
) as readonly string[]

/** twMerge group — labeled and icon-only size modifiers (one scale for all appearances). */
export const UI_BUTTON_SIZE_CLASSES = BUTTON_SIZE_SPECS.map(
  (spec) => spec.className,
) as readonly string[]
