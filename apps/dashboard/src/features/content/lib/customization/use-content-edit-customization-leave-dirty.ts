import type { FieldValues, UseFormReturn } from 'react-hook-form'
import { useFormBodyUnsaved } from '@rpg/ui/form'

import { composeFormLeaveDirty } from '@/lib/form-leave-dirty'
import { useSubclassUnsavedEditsBlocking } from '@/features/content/classes/hooks/use-subclass-unsaved-edits'

import { useCampaignAccessForm } from '../campaign-access/campaign-access-form-state'
import { useArmorClassAuthoringSave } from '../forms/shells/session/armor-class-authoring-session.lib'

/** Composed leave-dirty signal for edit-mode customization reset gating (read-only). */
export function useContentEditCustomizationLeaveDirty(form: UseFormReturn<FieldValues>): boolean {
  const bodyDirty = useFormBodyUnsaved({ control: form.control })
  const subclassEdits = useSubclassUnsavedEditsBlocking()
  const campaignAccess = useCampaignAccessForm()
  const { saveWithoutDirty } = useArmorClassAuthoringSave()

  return composeFormLeaveDirty({
    bodyDirty,
    extraUnsavedEdits: campaignAccess.isDirty || saveWithoutDirty,
    subclassEdits,
  })
}
