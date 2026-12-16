import type { FieldSize } from '../anatomy/field.client'
import { FieldLabelLine } from '../anatomy/field-label-content'
import { fieldPresentationSizeProps } from '../anatomy/field-presentation.lib'
import { fieldLabelVariants } from '../anatomy/field.variants'

export type FieldGroupSummaryDisclosureExpandedHeaderProps = {
  legend: string
  legendId: string
  size: FieldSize
}

export function FieldGroupSummaryDisclosureExpandedHeader({
  legend,
  legendId,
  size,
}: FieldGroupSummaryDisclosureExpandedHeaderProps) {
  return (
    <FieldLabelLine label={legend}>
      <span
        id={legendId}
        {...fieldPresentationSizeProps(size)}
        className={fieldLabelVariants({ copy: true })}
      >
        {legend}
      </span>
    </FieldLabelLine>
  )
}
