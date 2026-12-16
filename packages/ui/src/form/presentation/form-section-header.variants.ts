export {
  formHeadingRowActionSlotClasses as formSectionHeaderActionSlotClasses,
  formHeadingRowNameAccessoryRowClasses as formSectionHeaderLabelRowClasses,
} from './form-heading-row/form-heading-row.variants'

/** @deprecated Heading row grid layout lives on {@link FormHeadingRow} only. */
export function resolveFormSectionHeaderActionLayoutClasses(_options: {
  hasStackedHint: boolean
}): string {
  return ''
}
