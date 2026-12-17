'use client'

import { Field, useFieldRootContext } from './field.client'
import type { FieldHintPosition } from './field.variants'
import { FieldIntrinsicSpill } from './field-layout-intrinsic-spill.client'

export function FieldLayoutMessageRegionContent({
  hintPosition,
  autoRowIntrinsicSizing,
}: {
  hintPosition: FieldHintPosition
  autoRowIntrinsicSizing: boolean
}) {
  const { hasDerivedMeta, hasErrorMessage } = useFieldRootContext('FieldLayoutMessageRegionContent')
  const belowControlHint = hintPosition === 'below-control' ? <Field.Hint /> : null

  if (!autoRowIntrinsicSizing) {
    return (
      <>
        <Field.DerivedMeta />
        {belowControlHint}
        <Field.Error />
      </>
    )
  }

  return (
    <>
      {hasDerivedMeta ? (
        <FieldIntrinsicSpill>
          <Field.DerivedMeta />
        </FieldIntrinsicSpill>
      ) : null}
      {belowControlHint ? <FieldIntrinsicSpill>{belowControlHint}</FieldIntrinsicSpill> : null}
      {hasErrorMessage ? (
        <FieldIntrinsicSpill>
          <Field.Error />
        </FieldIntrinsicSpill>
      ) : null}
    </>
  )
}
