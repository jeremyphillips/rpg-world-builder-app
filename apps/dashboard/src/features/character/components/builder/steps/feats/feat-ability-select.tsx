import type { ReactNode } from 'react'

export type FeatAbilitySelectProps = {
  'aria-label': string
  value: string
  options: readonly { value: string; label: string }[]
  onValueChange: (value: string) => void
}

const SELECT_CLASS =
  'border-input bg-background text-foreground min-h-10 rounded-md border px-3 text-style-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export function FeatAbilitySelect({
  'aria-label': ariaLabel,
  value,
  options,
  onValueChange,
}: FeatAbilitySelectProps): ReactNode {
  return (
    <select
      aria-label={ariaLabel}
      className={SELECT_CLASS}
      value={value}
      onChange={(event) => onValueChange(event.target.value)}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}
