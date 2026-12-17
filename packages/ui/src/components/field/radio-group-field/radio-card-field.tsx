import { cn } from '../../../lib/utils'
import { Eyebrow } from '../../typography/eyebrow'
import {
  RadioCard,
  createRadioCardReselectClickHandler,
  type RadioCardOption,
} from '../../choice/radio-card.client'
import type { SelectionOptionCardDensity } from '../../selection-option-card/selection-option-card-anatomy.client'
import { RadioOptionCard, RadioOptionCardTitleAdornment } from './radio-option-card.client'
import type { CardSurfaceTone } from '../../card/card.variants'
import { radioCardGroupGapVariants } from '../../choice/radio-card.variants'
import { RadioGroup } from '../../choice/radio-group.client'
import { RadioFieldShell, type BaseRadioFieldProps } from './radio-field-shell'

export type RadioCardOptionGroup = {
  id: string
  eyebrow: string
  options: RadioCardOption[]
}

export interface RadioCardFieldProps extends BaseRadioFieldProps {
  options: RadioCardOption[]
  optionGroups?: RadioCardOptionGroup[]
  density?: SelectionOptionCardDensity
  name?: string
  disabled?: boolean
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** Forwarded to the group root so RHF's `field.onBlur` (touched state) can fire. */
  onBlur?: () => void
  tone?: CardSurfaceTone
}

type GroupedRadioCardOptionsProps = {
  idPrefix: string
  labelId: string
  density?: SelectionOptionCardDensity
  optionGroups: RadioCardOptionGroup[]
  name?: string
  disabled?: boolean
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  onBlur?: () => void
  tone?: CardSurfaceTone
}

function GroupedRadioCardOptions({
  idPrefix,
  labelId,
  density,
  optionGroups,
  name,
  disabled,
  value,
  defaultValue,
  onValueChange,
  onBlur,
  tone = 'subtle',
}: GroupedRadioCardOptionsProps) {
  return (
    <RadioGroup
      className={cn(radioCardGroupGapVariants({ variant: 'card', density }), 'gap-4')}
      aria-labelledby={labelId}
      name={name}
      disabled={disabled}
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange}
      onBlur={onBlur}
    >
      {optionGroups.map((group) => (
        <div key={group.id} className="flex flex-col gap-2">
          <Eyebrow size="xs">{group.eyebrow}</Eyebrow>
          <div className={radioCardGroupGapVariants({ variant: 'card', density })}>
            {group.options.map((option) => (
              <RadioOptionCard
                key={option.value}
                id={`${idPrefix}-${option.value}`}
                value={option.value}
                disabled={option.disabled}
                label={option.label}
                description={option.description}
                summaryItems={option.summaryItems}
                summaryLines={option.summaryLines}
                summaryContent={option.summaryContent}
                titleAdornment={
                  <RadioOptionCardTitleAdornment
                    badge={option.badge}
                    titleMeta={option.titleMeta}
                  />
                }
                density={density}
                tone={tone}
                onClick={createRadioCardReselectClickHandler(
                  option.value,
                  value,
                  onValueChange,
                  option.disabled,
                )}
              />
            ))}
          </div>
        </div>
      ))}
    </RadioGroup>
  )
}

/**
 * A labelled card-style radio group. The group is labelled via `aria-labelledby`
 * (a radiogroup is not a labelable element).
 */
export function RadioCardField({
  id,
  label,
  options,
  optionGroups,
  density,
  error,
  hint,
  hintPosition,
  info,
  required,
  width,
  name,
  disabled,
  value,
  defaultValue,
  onValueChange,
  onBlur,
  labelVisibility,
  chrome,
  tone = 'subtle',
}: RadioCardFieldProps) {
  return (
    <RadioFieldShell
      id={id}
      label={label}
      error={error}
      hint={hint}
      hintPosition={hintPosition}
      info={info}
      required={required}
      width={width}
      labelVisibility={labelVisibility}
      chrome={chrome}
      controlBand="content-sized"
    >
      {(labelId) =>
        optionGroups && optionGroups.length > 0 ? (
          <GroupedRadioCardOptions
            idPrefix={id}
            labelId={labelId}
            density={density}
            optionGroups={optionGroups}
            name={name}
            disabled={disabled}
            value={value}
            defaultValue={defaultValue}
            onValueChange={onValueChange}
            onBlur={onBlur}
            tone={tone}
          />
        ) : (
          <RadioCard
            idPrefix={id}
            aria-labelledby={labelId}
            name={name}
            disabled={disabled}
            density={density}
            tone={tone}
            value={value}
            defaultValue={defaultValue}
            onValueChange={onValueChange}
            onBlur={onBlur}
            options={options}
          />
        )
      }
    </RadioFieldShell>
  )
}
