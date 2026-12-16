import type { FieldSize } from './field.client'
import { FieldLabelLine } from './field-label-content'
import { fieldPresentationSizeProps } from './field-presentation.lib'
import { fieldLabelVariants } from './field.variants'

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
