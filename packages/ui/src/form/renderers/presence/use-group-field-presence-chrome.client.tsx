'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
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
import { resolveFieldErrorMessage } from '../../errors/resolve-field-error-message'
import { pathOwnsIssue } from '../../errors/resolve-tab-validation-state'
import type { FormIssue } from '../../errors/form-issue.types'
import type { OptionalDisclosureSourcePreviewContent } from '../../../components/field/anatomy/optional-disclosure-source-preview.client'
import type { FieldPresenceCommands } from './field-presence.types'

export type GroupFieldPresenceChromeState = {
  open: boolean
  summaryText?: string
  collapsedValidationMessage?: string
  sourcePreview?: OptionalDisclosureSourcePreviewContent
  attemptRemove: () => void
  confirmDialog: ReactNode
  handleCollapsedOpenChange: (nextOpen: boolean) => void
}

function issueBelongsToOptionalDisclosureGroup(issue: FormIssue, fullName: string): boolean {
  const candidates = [issue.path, issue.presentationPath, issue.claim?.target].filter(
    (path): path is string => typeof path === 'string' && path.length > 0,
  )
  return candidates.some(
    (path) => path === fullName || pathOwnsIssue(fullName, path) || pathOwnsIssue(path, fullName),
  )
}

export function useGroupFieldPresenceChrome({
  item,
  disclosure,
  fullName,
  namePrefix,
  formRecord,
  watched,
  commands,
}: {
  item: GroupConfig
  disclosure: NonNullable<GroupConfig['optionalDisclosure']>
  fullName: string
  namePrefix?: string
  formRecord: Record<string, unknown>
  watched: unknown
  commands: FieldPresenceCommands
}): GroupFieldPresenceChromeState {
  const present = optionalGroupPresent(formRecord, disclosure, watched, namePrefix)
  const [manualOpen, setManualOpen] = useState(false)
  const [collapsedByUser, setCollapsedByUser] = useState(false)
  const ui = useFormUiContext()
  const { issues, hasAttemptedSubmit, hasAttemptedPublish, publishPresentationEnabled } =
    useFormValidationPresentation()
  const { defaultValues } = useFormState({ name: fullName })
  const defaultsRef = useRef(defaultValues)

  useEffect(() => {
    if (defaultsRef.current === defaultValues) return
    defaultsRef.current = defaultValues
    setManualOpen(false)
    setCollapsedByUser(false)
  }, [defaultValues])

  const validationSessionExpanded = isPresentationSessionExpanded({
    validationPresentation: ui.validationPresentation,
    hasAttemptedSubmit,
    hasAttemptedPublish,
    publishPresentationEnabled,
  })

  const groupValidationIssues = useMemo(() => {
    if (!validationSessionExpanded) return []
    return issues.filter((issue) => issueBelongsToOptionalDisclosureGroup(issue, fullName))
  }, [validationSessionExpanded, issues, fullName])

  const hasValidationUnderGroup = groupValidationIssues.length > 0

  const validationOpensGroup = hasValidationUnderGroup && disclosure.expandWhenPopulated !== false

  const open =
    manualOpen ||
    validationOpensGroup ||
    (disclosure.expandWhenPresent === true && present) ||
    (disclosure.expandWhenPopulated !== false && commands.isPopulated && !collapsedByUser)

  const collapsedValidationMessage = useMemo(() => {
    if (open || !hasValidationUnderGroup) return undefined
    const fieldIssues = groupValidationIssues.filter(
      (issue) => issue.severity === 'field' && issue.claim?.kind !== 'row',
    )
    const primary = fieldIssues[0] ?? groupValidationIssues[0]
    const message = primary ? resolveFieldErrorMessage(primary.message) : undefined
    return message && message.length > 0 ? message : undefined
  }, [groupValidationIssues, hasValidationUnderGroup, open])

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
      commands.requestRemove()
      setCollapsedByUser(true)
      setManualOpen(false)
    },
  })

  const handleCollapsedOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) return
    setCollapsedByUser(false)
    setManualOpen(true)
    commands.requestAdd()
  }

  return {
    open,
    summaryText,
    collapsedValidationMessage,
    sourcePreview,
    attemptRemove: attemptClear,
    confirmDialog,
    handleCollapsedOpenChange,
  }
}
