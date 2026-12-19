import type { FormItem } from '@rpg/ui/form'

/** Sealed dialog host binding for access-settings capabilities — constructed only in lib. */
export type MasterDetailAvailabilityDialogHost = {
  readonly formItems: FormItem[]
  /** When set, used by the staged access dialog instead of dialog-disclosure items. */
  readonly stagedFormItems?: FormItem[]
  readonly namePrefix: string
  readonly fieldId: string
  readonly idPrefix: string
  readonly rowTitle?: string
}

export function createMasterDetailAvailabilityDialogHost(input: {
  formItems: FormItem[]
  stagedFormItems?: FormItem[]
  namePrefix: string
  fieldId: string
  idPrefix: string
  rowTitle?: string
}): MasterDetailAvailabilityDialogHost {
  return {
    formItems: input.formItems,
    stagedFormItems: input.stagedFormItems,
    namePrefix: input.namePrefix,
    fieldId: input.fieldId,
    idPrefix: input.idPrefix,
    rowTitle: input.rowTitle,
  }
}
