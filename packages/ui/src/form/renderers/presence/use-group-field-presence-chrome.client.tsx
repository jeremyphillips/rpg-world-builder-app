'use client'

import * as React from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useFormState } from 'react-hook-form'

import type { GroupConfig } from '../../field-config'
import { collectDependentClearingFields } from '../../config/confirm-before-clear.lib'
import { useDependsOnValues } from '../../config/form-depends-on.client'
import { useConfirmBeforeClear } from '../../config/use-confirm-before-clear.client'
import { optionalDisclosureDependsOnPaths } from '../../config/optional-disclosure-config.lib'
import { optionalGroupPresent } from '../../containers/optional-disclosure-group.lib'
import { useFormUiContext } from '../../context/form-ui.context'
import { useFormValidationPresentation } from '../../hooks/use-form-validation-presentation.client'
import { isPresentationSessionExpanded } from '../../errors/resolve-field-error-presentation.lib'
import { pathOwnsIssue } from '../../errors/resolve-tab-validation-state'
import type { OptionalDisclosureSourcePreviewContent } from '../../../components/ui/optional-disclosure-source-preview.client'
import type { FieldPresenceWritePort } from './field-presence-write-port.types'

export type GroupFieldPresenceChromeState = {
  open: boolean
  summaryText?: string
  sourcePreview?: OptionalDisclosureSourcePreviewContent
  attemptRemove: () => void
  confirmDialog: React.ReactNode
  handleCollapsedOpenChange: (nextOpen: boolean) => void
}

export function useGroupFieldPresenceChrome({
  item,
  disclosure,
  fullName,
  namePrefix,
  formRecord,
  watched,
  writePort,
}: {
  item: GroupConfig
  disclosure: NonNullable<GroupConfig['optionalDisclosure']>
  fullName: string
  namePrefix?: string
  formRecord: Record<string, unknown>
  watched: unknown
  writePort: FieldPresenceWritePort
}): GroupFieldPresenceChromeState {
  const present = optionalGroupPresent(formRecord, disclosure, watched, namePrefix)
  const [manualOpen, setManualOpen] = useState(false)
  const collapsedByUserRef = useRef(false)
  const ui = useFormUiContext()
  const { issues, hasAttemptedSubmit, hasAttemptedPublish, publishPresentationEnabled } =
    useFormValidationPresentation()
  const { defaultValues } = useFormState({ name: fullName })
  const defaultsRef = useRef(defaultValues)

  useEffect(() => {
    if (defaultsRef.current === defaultValues) return
    defaultsRef.current = defaultValues
    setManualOpen(false)
    collapsedByUserRef.current = false
  }, [defaultValues])

  const validationSessionExpanded = isPresentationSessionExpanded({
    validationPresentation: ui.validationPresentation,
    hasAttemptedSubmit,
    hasAttemptedPublish,
    publishPresentationEnabled,
  })

  const hasValidationUnderGroup = useMemo(() => {
    if (!validationSessionExpanded) return false
    return issues.some((issue) => {
      const candidates = [issue.path, issue.presentationPath, issue.claim?.target].filter(
        (path): path is string => typeof path === 'string' && path.length > 0,
      )
      return candidates.some(
        (path) =>
          path === fullName || pathOwnsIssue(fullName, path) || pathOwnsIssue(path, fullName),
      )
    })
  }, [validationSessionExpanded, issues, fullName])

  const open =
    manualOpen ||
    hasValidationUnderGroup ||
    (disclosure.expandWhenPresent === true && present) ||
    (disclosure.expandWhenPopulated !== false &&
      writePort.isPopulated &&
      !collapsedByUserRef.current)

  const dependencyValues = useDependsOnValues(
    optionalDisclosureDependsOnPaths(disclosure),
    namePrefix,
  )
  const summaryText = disclosure.summary?.resolve(dependencyValues, { open })
  const sourcePreview = open ? disclosure.sourcePreview?.resolve(dependencyValues) : undefined

  const { attemptClear, confirmDialog } = useConfirmBeforeClear({
    confirmBeforeClear: disclosure.confirmBeforeClear,
    clearingFields: collectDependentClearingFields(item.fields),
    namePrefix,
    onClear: () => {
      writePort.requestRemove()
      collapsedByUserRef.current = true
      setManualOpen(false)
    },
  })

  const handleCollapsedOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) return
    collapsedByUserRef.current = false
    setManualOpen(true)
    writePort.requestAdd({ dependencyValues })
  }

  return {
    open,
    summaryText,
    sourcePreview,
    attemptRemove: attemptClear,
    confirmDialog,
    handleCollapsedOpenChange,
  }
}
