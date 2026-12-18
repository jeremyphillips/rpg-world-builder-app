import { useEffect } from 'react'
import { useFormContext, type FieldValues } from 'react-hook-form'
import type { CatalogLayer, ContentValidationIntent } from '@rpg/contracts'

import type { AnyContentFormDef, ContentFormCtx } from '../registry/content-form-registry'
import {
  isFormSaveLifecycleProbeEnabled,
  registerFormSaveLifecycleDirtyComposition,
} from './form-save-lifecycle-probe.lib'
import { resolveOverlayBaselineDrift } from './form-save-lifecycle-overlay-drift.lib'

export type FormSaveLifecycleOverlayDriftProbeProps = {
  def: AnyContentFormDef
  catalogLayer: CatalogLayer
  layoutCtx: ContentFormCtx
  validationIntent: ContentValidationIntent
  overlayBaseline: Record<string, unknown> | null
  catalogSeed?: Record<string, unknown>
}

/** Registers overlay baseline drift for investigation dirty composition (edit / system records). */
export function FormSaveLifecycleOverlayDriftProbe({
  def,
  catalogLayer,
  layoutCtx,
  validationIntent,
  overlayBaseline,
  catalogSeed,
}: FormSaveLifecycleOverlayDriftProbeProps) {
  const form = useFormContext<FieldValues>()

  useEffect(() => {
    if (!isFormSaveLifecycleProbeEnabled()) {
      return undefined
    }
    return registerFormSaveLifecycleDirtyComposition(form, () => ({
      overlayBaselineDrift: resolveOverlayBaselineDrift({
        def,
        catalogLayer,
        layoutCtx,
        validationIntent,
        overlayBaseline,
        catalogSeed,
        formValues: form.getValues() as Record<string, unknown>,
      }),
    }))
  }, [catalogLayer, catalogSeed, def, form, layoutCtx, overlayBaseline, validationIntent])

  return null
}
