'use client'

import type { ReactElement, ReactNode } from 'react'

import {
  FieldRowParticipationProvider,
  useFieldRowParticipation,
} from './field-row-anatomy.context'
import type { ComponentProps } from 'react'

import { Button } from './button.client'
import { ActionIcon } from './action-icon.client'
import { Field, FieldErrorText, FieldHintText, type FieldSize } from './field.client'
import { fieldRowParticipationClasses } from './field-root.lib'
import { FieldControlRegion, FieldLabelRegion, FieldMessageRegion } from './field-anatomy-regions'
import { FieldLabelContent } from './field-label-content'
import { fieldPresentationSizeProps } from './field-presentation.lib'
import { fieldAnatomyStackVariants, fieldLabelVariants } from './field.variants'
import { splitOptionalDisclosureSummary } from './optional-disclosure-inherited.lib'
import { OptionalDisclosureInheritedLine } from './optional-disclosure-inherited-line.client'
import { cn } from '../../lib/utils'
import type { OptionalDisclosureActionVerb } from '../../form/config/optional-disclosure-actions.lib'
import {
  optionalDisclosureActionButtonProps,
  type OptionalDisclosureActionPlacement,
} from '../../form/optional-disclosure-action-size.lib'
import {
  OptionalDisclosureSourcePreview,
  type OptionalDisclosureSourcePreviewContent,
} from './optional-disclosure-source-preview.client'
import {
  optionalDisclosureErrorId,
  optionalDisclosureHintId,
} from './optional-disclosure-open-feedback.lib'
import { FieldLayout } from './field-layout'

export type OptionalFieldDisclosureProps = {
  controlId: string
  fieldLabel: string
  addLabel: string
  addAccessibleName: string
  addAction?: Extract<OptionalDisclosureActionVerb, 'add' | 'edit'>
  removeLabel?: string
  removeAccessibleName: string
  removeAction?: Extract<OptionalDisclosureActionVerb, 'clear'>
  open: boolean
  onOpenChange: (open: boolean) => void
  onRemove: () => void
  /**
   * Presentation scale — disclosure label, open guidance (`hint`), errors, and
   * message-region spacing. Matches leaf field presentation, not control geometry.
   */
  size?: FieldSize
  /** Action button scale; defaults to `size` when omitted. */
  controlSize?: FieldSize
  children: ReactNode
  /** Persistent label row instead of an add-only button. */
  labeled?: boolean
  /**
   * Collapsed inherited summary (source context, gate copy). Uses
   * {@link OptionalDisclosureInheritedLine} typography — not field-hint scale.
   */
  summary?: string
  /** Disables the add action while the disclosure is collapsed. */
  addDisabled?: boolean
  /**
   * Field guidance while open — {@link FieldHintText} in the message track.
   * Suppressed when `error` is set (below-control hint convention).
   */
  hint?: string
  /** Validation error while open — {@link FieldErrorText}; takes precedence over `hint`. */
  error?: string
  /**
   * Custom message-track content only — pass a `ReactNode` you own (e.g. a composed layout).
   * Do not pass plain strings: label-scale copy belongs in `FieldSupportingText`
   * inside this node; field guidance strings belong on `hint`.
   */
  message?: ReactNode
  /** Inherited source context shown only while open. */
  sourcePreview?: OptionalDisclosureSourcePreviewContent
  /**
   * When true, renders {@link FieldLayout} regions (for {@link FormField} / joined-pair shells)
   * instead of a standalone disclosure stack.
   */
  participateInParentFieldLayout?: boolean
}

type OptionalDisclosureActionProps = Omit<ComponentProps<typeof Button>, 'variant' | 'size'> & {
  action: OptionalDisclosureActionVerb
  placement: OptionalDisclosureActionPlacement
  fieldSize: FieldSize
  children: ReactNode
}

/** Text add/edit/clear action for optional disclosure shells. */
export function OptionalDisclosureAction({
  action,
  placement,
  fieldSize,
  children,
  className,
  ...props
}: OptionalDisclosureActionProps) {
  return (
    <Button
      {...optionalDisclosureActionButtonProps({ placement, fieldSize })}
      className={cn('shrink-0', className)}
      {...props}
    >
      <ActionIcon action={action} size="owner" />
      {children}
    </Button>
  )
}

/** Collapses an optional field behind a compact add control until opened or populated. */
function DisclosureSummary({
  id,
  summary,
  size,
}: {
  id: string
  summary?: string
  size: FieldSize
}) {
  if (!summary) return null
  return (
    <OptionalDisclosureInheritedLine
      id={id}
      size={size}
      {...splitOptionalDisclosureSummary(summary)}
    />
  )
}

/** `fieldLabelVariants` pins `self-start`, which lifts the label above the action. */
function disclosureLabelClass(): string {
  return cn(fieldLabelVariants(), 'self-center')
}

function DisclosureHeaderRow({ label, action }: { label: ReactNode; action: ReactNode }) {
  return (
    <div className="flex w-full min-w-0 items-center justify-between gap-2">
      <span className="min-w-0">{label}</span>
      <span className="shrink-0">{action}</span>
    </div>
  )
}

/**
 * Joins a parent anatomy-grid row. The header stays in the label track and the
 * control stays in the control track, so sibling fields share one baseline.
 * Descendants must not also span that grid.
 */
function DisclosureAnatomy({
  size,
  label,
  control,
  message,
}: {
  size: FieldSize
  label: ReactNode
  control: ReactNode
  message?: ReactNode
}) {
  return (
    <div className={cn(fieldRowParticipationClasses, 'min-w-0')} data-field-row-participant="">
      <FieldLabelRegion size={size}>{label}</FieldLabelRegion>
      <FieldControlRegion>
        <FieldRowParticipationProvider participates={false}>
          {control}
        </FieldRowParticipationProvider>
      </FieldControlRegion>
      <FieldMessageRegion size={size}>
        {message ? <div className="min-w-0 max-w-full">{message}</div> : null}
      </FieldMessageRegion>
    </div>
  )
}

function collapsedScalarAddControl(addButton: ReactNode, summaryNode: ReactNode, summary?: string) {
  if (!summary) return addButton
  return (
    <div className="flex min-w-0 flex-col gap-1">
      {addButton}
      {summaryNode}
    </div>
  )
}

function showCollapsedAdd(addDisabled: boolean, summary?: string): boolean {
  return !addDisabled || Boolean(summary)
}

function collapsedAddControl(
  addButton: ReactNode,
  summaryNode: ReactNode,
  summary: string | undefined,
  addDisabled: boolean,
): ReactNode {
  if (!showCollapsedAdd(addDisabled, summary)) return null
  return collapsedScalarAddControl(addButton, summaryNode, summary)
}

function CollapsedLabeledAddHeader({
  size,
  fieldLabel,
  addButton,
  showAdd,
}: {
  size: FieldSize
  fieldLabel: string
  addButton: ReactNode
  showAdd: boolean
}) {
  return (
    <DisclosureHeaderRow
      label={
        <span {...fieldPresentationSizeProps(size)} className={disclosureLabelClass()}>
          <FieldLabelContent label={fieldLabel} />
        </span>
      }
      action={showAdd ? addButton : null}
    />
  )
}

function CollapsedDisclosureInAnatomyRow({
  size,
  fieldLabel,
  labeled,
  addButton,
  summaryNode,
  collapsedAdd,
  showAdd,
}: {
  size: FieldSize
  fieldLabel: string
  labeled: boolean
  addButton: ReactNode
  summaryNode: ReactNode
  collapsedAdd: ReactNode
  showAdd: boolean
}) {
  if (!labeled && collapsedAdd === null) return null
  return (
    <DisclosureAnatomy
      size={size}
      label={
        labeled ? (
          <CollapsedLabeledAddHeader
            size={size}
            fieldLabel={fieldLabel}
            addButton={addButton}
            showAdd={showAdd}
          />
        ) : null
      }
      control={labeled ? null : collapsedAdd}
      message={labeled ? summaryNode : null}
    />
  )
}

function CollapsedDisclosureStack({
  size,
  fieldLabel,
  labeled,
  addButton,
  summaryNode,
  collapsedAdd,
  showAdd,
}: {
  size: FieldSize
  fieldLabel: string
  labeled: boolean
  addButton: ReactNode
  summaryNode: ReactNode
  collapsedAdd: ReactNode
  showAdd: boolean
}) {
  if (!labeled) return collapsedAdd

  return (
    <div className={fieldAnatomyStackVariants({ size })}>
      <CollapsedLabeledAddHeader
        size={size}
        fieldLabel={fieldLabel}
        addButton={addButton}
        showAdd={showAdd}
      />
      {summaryNode}
    </div>
  )
}

function CollapsedOptionalFieldDisclosure({
  size,
  fieldLabel,
  labeled,
  inAnatomyRow,
  addButton,
  summaryNode,
  summary,
  addDisabled,
}: {
  size: FieldSize
  fieldLabel: string
  labeled: boolean
  inAnatomyRow: boolean
  addButton: ReactNode
  summaryNode: ReactNode
  summary?: string
  addDisabled: boolean
}) {
  const showAdd = showCollapsedAdd(addDisabled, summary)
  const collapsedAdd = collapsedAddControl(addButton, summaryNode, summary, addDisabled)
  const layoutProps = {
    size,
    fieldLabel,
    labeled,
    addButton,
    summaryNode,
    collapsedAdd,
    showAdd,
  }

  if (inAnatomyRow) {
    return <CollapsedDisclosureInAnatomyRow {...layoutProps} />
  }

  return <CollapsedDisclosureStack {...layoutProps} />
}

function optionalDisclosureGuidanceNodes(
  controlId: string,
  presentationSize: FieldSize,
  hint?: string,
  error?: string,
): ReactNode {
  if (error) {
    return (
      <FieldErrorText id={optionalDisclosureErrorId(controlId)} size={presentationSize}>
        {error}
      </FieldErrorText>
    )
  }
  if (!hint) return null
  return (
    <FieldHintText
      id={optionalDisclosureHintId(controlId)}
      size={presentationSize}
      className="min-w-0 max-w-full break-words"
    >
      {hint}
    </FieldHintText>
  )
}

function composeOptionalDisclosureOpenMessageTrack({
  labeled,
  summary,
  summaryNode,
  guidanceNode,
  message,
}: {
  labeled: boolean
  summary?: string
  summaryNode: ReactNode
  guidanceNode: ReactNode
  message?: ReactNode
}): ReactNode | null {
  const summaryInTrack = labeled && Boolean(summary)
  if (!summaryInTrack && guidanceNode == null && message == null) return null
  return (
    <>
      {summaryInTrack ? summaryNode : null}
      {guidanceNode}
      {message}
    </>
  )
}

function OpenDisclosureMessageRegion({
  presentationSize,
  labeled,
  summary,
  summaryNode,
  guidanceNode,
  message,
}: {
  presentationSize: FieldSize
  labeled: boolean
  summary?: string
  summaryNode: ReactNode
  guidanceNode: ReactNode
  message?: ReactNode
}) {
  const messageTrack = composeOptionalDisclosureOpenMessageTrack({
    labeled,
    summary,
    summaryNode,
    guidanceNode,
    message,
  })
  if (!messageTrack) return null
  return (
    <FieldMessageRegion size={presentationSize}>
      <div className="min-w-0 max-w-full">{messageTrack}</div>
    </FieldMessageRegion>
  )
}

function DisclosureAddButton({
  controlId,
  addLabel,
  addAccessibleName,
  addAction,
  labeled,
  fieldSize,
  summaryId,
  addDisabled,
  onOpenChange,
}: {
  controlId: string
  addLabel: string
  addAccessibleName: string
  addAction: 'add' | 'edit'
  labeled: boolean
  fieldSize: FieldSize
  summaryId?: string
  addDisabled: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <OptionalDisclosureAction
      action={addAction}
      placement={labeled ? 'inlineWithLabel' : 'standalone'}
      fieldSize={fieldSize}
      className={labeled ? undefined : 'w-fit justify-start'}
      aria-label={addAccessibleName}
      aria-controls={controlId}
      aria-expanded={false}
      aria-describedby={summaryId}
      disabled={addDisabled || undefined}
      onClick={() => {
        if (addDisabled) return
        onOpenChange(true)
      }}
    >
      {addLabel}
    </OptionalDisclosureAction>
  )
}

function OpenOptionalFieldDisclosure({
  presentationSize,
  actionSize,
  controlId,
  fieldLabel,
  removeLabel,
  removeAccessibleName,
  removeAction,
  inAnatomyRow,
  labeled,
  summary,
  hint,
  error,
  message,
  summaryNode,
  sourcePreview,
  onRemove,
  children,
}: {
  presentationSize: FieldSize
  actionSize: FieldSize
  controlId: string
  fieldLabel: string
  removeLabel: string
  removeAccessibleName: string
  removeAction: 'clear'
  inAnatomyRow: boolean
  labeled: boolean
  summary?: string
  hint?: string
  error?: string
  message?: ReactNode
  summaryNode: ReactNode
  sourcePreview?: OptionalDisclosureSourcePreviewContent
  onRemove: () => void
  children: ReactNode
}) {
  const hintId = hint && !error ? optionalDisclosureHintId(controlId) : undefined
  const removeButton = (
    <OptionalDisclosureAction
      action={removeAction}
      placement="inlineWithLabel"
      fieldSize={actionSize}
      aria-label={removeAccessibleName}
      aria-describedby={hintId}
      onClick={onRemove}
    >
      {removeLabel}
    </OptionalDisclosureAction>
  )
  const fieldLabelNode = (
    <span
      aria-hidden
      {...fieldPresentationSizeProps(presentationSize)}
      className={disclosureLabelClass()}
    >
      <FieldLabelContent label={fieldLabel} />
    </span>
  )
  const header = <DisclosureHeaderRow label={fieldLabelNode} action={removeButton} />
  const sourcePreviewNode = (
    <OptionalDisclosureSourcePreview
      id={sourcePreview ? `${controlId}-source-preview` : undefined}
      preview={sourcePreview}
      size={presentationSize}
    />
  )
  const control = (
    <div className={fieldAnatomyStackVariants({ size: presentationSize })}>
      {sourcePreviewNode}
      {children}
    </div>
  )
  const guidanceNode = optionalDisclosureGuidanceNodes(controlId, presentationSize, hint, error)

  const messageRegion = (
    <OpenDisclosureMessageRegion
      presentationSize={presentationSize}
      labeled={labeled}
      summary={summary}
      summaryNode={summaryNode}
      guidanceNode={guidanceNode}
      message={message}
    />
  )

  if (inAnatomyRow) {
    return (
      <DisclosureAnatomy
        size={presentationSize}
        label={header}
        control={control}
        message={composeOptionalDisclosureOpenMessageTrack({
          labeled,
          summary,
          summaryNode,
          guidanceNode,
          message,
        })}
      />
    )
  }

  return (
    <div className={fieldAnatomyStackVariants({ size: presentationSize })}>
      {header}
      {sourcePreviewNode}
      {children}
      {messageRegion}
    </div>
  )
}

function OptionalDisclosureParentFieldLayout({
  presentationSize,
  actionSize,
  labeled,
  fieldLabel,
  addButton,
  summaryNode,
  summary,
  addDisabled,
  open,
  controlId,
  removeLabel,
  removeAccessibleName,
  removeAction,
  hint,
  error,
  message,
  sourcePreview,
  onRemove,
  children,
}: {
  presentationSize: FieldSize
  actionSize: FieldSize
  labeled: boolean
  fieldLabel: string
  addButton: ReactNode
  summaryNode: ReactNode
  summary?: string
  addDisabled: boolean
  open: boolean
  controlId: string
  removeLabel: string
  removeAccessibleName: string
  removeAction: 'clear'
  hint?: string
  error?: string
  message?: ReactNode
  sourcePreview?: OptionalDisclosureSourcePreviewContent
  onRemove: () => void
  children: ReactNode
}) {
  if (!open) {
    const collapsedAdd = collapsedAddControl(addButton, summaryNode, summary, addDisabled)
    const showAdd = showCollapsedAdd(addDisabled, summary)
    return (
      <FieldLayout
        wrapControl={false}
        showMessageRegion={labeled}
        layoutMessage={labeled ? summaryNode : undefined}
        size={presentationSize}
        controlSize={actionSize}
        label={
          labeled ? (
            <CollapsedLabeledAddHeader
              size={presentationSize}
              fieldLabel={fieldLabel}
              addButton={addButton}
              showAdd={showAdd}
            />
          ) : null
        }
        control={labeled ? null : collapsedAdd}
      />
    )
  }

  const removeButton = (
    <OptionalDisclosureAction
      action={removeAction}
      placement="inlineWithLabel"
      fieldSize={actionSize}
      aria-label={removeAccessibleName}
      aria-describedby={hint && !error ? optionalDisclosureHintId(controlId) : undefined}
      onClick={onRemove}
    >
      {removeLabel}
    </OptionalDisclosureAction>
  )
  const fieldLabelNode = (
    <span
      aria-hidden
      {...fieldPresentationSizeProps(presentationSize)}
      className={disclosureLabelClass()}
    >
      <FieldLabelContent label={fieldLabel} />
    </span>
  )
  const header = <DisclosureHeaderRow label={fieldLabelNode} action={removeButton} />
  const sourcePreviewNode = (
    <OptionalDisclosureSourcePreview
      id={sourcePreview ? `${controlId}-source-preview` : undefined}
      preview={sourcePreview}
      size={presentationSize}
    />
  )
  const control = (
    <div className={fieldAnatomyStackVariants({ size: presentationSize })}>
      {sourcePreviewNode}
      <FieldRowParticipationProvider participates={false}>
        <Field.Control>{children as ReactElement}</Field.Control>
      </FieldRowParticipationProvider>
    </div>
  )
  const guidanceNode = optionalDisclosureGuidanceNodes(controlId, presentationSize, hint, error)
  const messageTrack = composeOptionalDisclosureOpenMessageTrack({
    labeled,
    summary,
    summaryNode,
    guidanceNode,
    message,
  })

  return (
    <FieldLayout
      wrapControl={false}
      showMessageRegion={messageTrack != null}
      layoutMessage={
        messageTrack != null ? <div className="min-w-0 max-w-full">{messageTrack}</div> : undefined
      }
      size={presentationSize}
      controlSize={actionSize}
      label={header}
      control={control}
    />
  )
}

export function OptionalFieldDisclosure({
  controlId,
  fieldLabel,
  addLabel,
  addAccessibleName,
  addAction = 'add',
  removeLabel = 'Remove',
  removeAccessibleName,
  removeAction = 'clear',
  open,
  onOpenChange,
  onRemove,
  size = 'md',
  controlSize,
  children,
  labeled = false,
  summary,
  addDisabled = false,
  hint,
  error,
  message,
  sourcePreview,
  participateInParentFieldLayout = false,
}: OptionalFieldDisclosureProps) {
  const presentationSize = size
  const actionSize = controlSize ?? size
  const summaryId = `${controlId}-summary`
  const inAnatomyRow = useFieldRowParticipation()
  const summaryNode = <DisclosureSummary id={summaryId} summary={summary} size={presentationSize} />
  const addButton = (
    <DisclosureAddButton
      controlId={controlId}
      addLabel={addLabel}
      addAccessibleName={addAccessibleName}
      addAction={addAction}
      labeled={labeled}
      fieldSize={actionSize}
      summaryId={summary ? summaryId : undefined}
      addDisabled={addDisabled}
      onOpenChange={onOpenChange}
    />
  )

  if (participateInParentFieldLayout) {
    return (
      <OptionalDisclosureParentFieldLayout
        presentationSize={presentationSize}
        actionSize={actionSize}
        labeled={labeled}
        fieldLabel={fieldLabel}
        addButton={addButton}
        summaryNode={summaryNode}
        summary={summary}
        addDisabled={addDisabled}
        open={open}
        controlId={controlId}
        removeLabel={removeLabel}
        removeAccessibleName={removeAccessibleName}
        removeAction={removeAction}
        hint={hint}
        error={error}
        message={message}
        sourcePreview={sourcePreview}
        onRemove={onRemove}
      >
        {children}
      </OptionalDisclosureParentFieldLayout>
    )
  }

  if (!open) {
    return (
      <CollapsedOptionalFieldDisclosure
        size={presentationSize}
        fieldLabel={fieldLabel}
        labeled={labeled}
        inAnatomyRow={inAnatomyRow}
        addButton={addButton}
        summaryNode={summaryNode}
        summary={summary}
        addDisabled={addDisabled}
      />
    )
  }

  return (
    <OpenOptionalFieldDisclosure
      presentationSize={presentationSize}
      actionSize={actionSize}
      controlId={controlId}
      fieldLabel={fieldLabel}
      removeLabel={removeLabel}
      removeAccessibleName={removeAccessibleName}
      removeAction={removeAction}
      inAnatomyRow={inAnatomyRow}
      labeled={labeled}
      summary={summary}
      hint={hint}
      error={error}
      message={message}
      summaryNode={summaryNode}
      sourcePreview={sourcePreview}
      onRemove={onRemove}
    >
      {children}
    </OpenOptionalFieldDisclosure>
  )
}
