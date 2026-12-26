'use client'

import * as React from 'react'

import { useFloatingLabelFieldState } from './floating-label-field.context'
import { useFieldAnatomyGridPlacement, useFieldRowParticipation } from './field-row-anatomy.context'
import { cn } from '../../../lib/utils'
import type { FieldWidth } from './field-control.variants'
import {
  buildFieldRootContextValue,
  resolveFieldRootClassName,
  type FieldSize,
} from './field-root.lib'
import { fieldPresentationSizeProps } from './field-presentation.lib'
import { resolveFieldAutoRowIntrinsicSizing } from './field-intrinsic-row.lib'
import { FieldDerivedMeta } from './field-derived-meta.client'
import { useFieldDerivedMetaContext } from './field-derived-meta-context.client'
import {
  fieldHintPresentationVariants,
  fieldLabelVariants,
  type FieldHintPosition,
  type FieldLabelPlacement,
} from './field.variants'
import type { FieldLabelVisibility } from '../../../form/form-heading.lib'
import { resolveControlRequiredProps } from './field-required.lib'
import { Icon } from '../../icon/icon'

interface FieldContextValue {
  controlId: string
  hintId: string
  errorId: string
  derivedMetaId: string
  hasError: boolean
  /** Drives message-region mount and inline `Field.Error` — requires non-empty copy. */
  hasErrorMessage: boolean
  hasHint: boolean
  hasDerivedMeta: boolean
  reserveDerivedMetaSpace: boolean
  describedBy: string | undefined
  hintPosition: FieldHintPosition
  size: FieldSize
  controlSize: FieldSize
  required: boolean
  /** Owned-label visibility. Undefined means the slot falls through to visible. */
  labelVisibility?: FieldLabelVisibility
  error?: string
  hint?: string
  hintIcon?: 'info'
  autoRowIntrinsicSizing: boolean
  /** Row subgrid tracks stay three-deep even when heading/message are empty. */
  preserveEmptyAnatomyRegions: boolean
}

const FieldContext = React.createContext<FieldContextValue | null>(null)

function useFieldContext(part: string): FieldContextValue {
  const context = React.useContext(FieldContext)
  if (!context) {
    throw new Error(`${part} must be used within <Field.Root>`)
  }
  return context
}

/** Field root ids and message wiring. Used by composites that render inside `Field.Root`. */
export function useFieldRootContext(part = 'useFieldRootContext'): FieldContextValue {
  return useFieldContext(part)
}

/** Resolved control scale from the nearest field root (presentation size is separate). */
export function useResolvedFieldControlSize(): FieldSize {
  return useFieldRootContext('useResolvedFieldControlSize').controlSize
}

/** Field control scale when nested in `Field.Root`; undefined for standalone controls. */
export function useOptionalResolvedFieldControlSize(): FieldSize | undefined {
  return React.useContext(FieldContext)?.controlSize
}

/** Owned-label visibility from the nearest field root. Undefined outside a root. */
export function useOptionalFieldLabelVisibility(): FieldLabelVisibility | undefined {
  return React.useContext(FieldContext)?.labelVisibility
}

/** `aria-describedby` from the nearest field root. Undefined outside a root. */
export function useOptionalFieldDescribedBy(): string | undefined {
  return React.useContext(FieldContext)?.describedBy
}

/** Error chrome from the nearest field root. False outside a root. */
export function useOptionalFieldRootHasError(): boolean {
  return React.useContext(FieldContext)?.hasError ?? false
}

export interface FieldRootProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Override the generated control id (e.g. to match an external schema). */
  id?: string
  /** Field name — surfaced as a `data-field` hook for the schema renderer. */
  name?: string
  size?: FieldSize
  /** Control geometry; defaults to {@link size} when omitted. */
  controlSize?: FieldSize
  width?: FieldWidth
  required?: boolean
  /** Field-level validation message; presence drives the error state + aria. */
  error?: string
  /**
   * When set, drives invalid chrome and `aria-invalid` even when `error` is
   * omitted (e.g. row-level error placement suppresses visible error text).
   */
  invalid?: boolean
  /** Overrides the auto-computed `aria-describedby` for the control. */
  describedBy?: string
  /** Noninteractive recommendation summary linked via `aria-describedby`. */
  hasRecommendationSummary?: boolean
  recommendationSummaryId?: string
  /** Helper text shown when there is no error (below-control) or always (below-label). */
  hint?: string
  /** Where helper text renders — drives hint visibility and `aria-describedby`. */
  hintPosition?: FieldHintPosition
  /** Info icon inside the hint. The hint id still covers the icon and the text. */
  hintIcon?: 'info'
  /**
   * Visibility of this field's owned label. Nested roots replace it; segment
   * labels do not read it.
   */
  labelVisibility?: FieldLabelVisibility
  /**
   * Flat three-region layout (`FieldLayout` / toggle adapters). Root uses no
   * stack gap — spacing is owned by `ui-field` `--field-region-gap`.
   */
  anatomy?: boolean
  /**
   * Participate in a parent anatomy-grid row via CSS subgrid (`row-span-3` +
   * `grid-rows-subgrid`). Implies {@link anatomy}. Prototype / schema-row use.
   */
  rowParticipation?: boolean
}

const FieldRoot = React.forwardRef<HTMLDivElement, FieldRootProps>(
  (
    {
      id,
      name,
      size = 'md',
      controlSize,
      width = 'full',
      required = false,
      error,
      invalid,
      describedBy: describedByOverride,
      hasRecommendationSummary,
      recommendationSummaryId,
      hint,
      hintPosition = 'below-label',
      hintIcon,
      labelVisibility,
      anatomy = false,
      rowParticipation = false,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId()
    const controlId = id ?? generatedId
    const { meta: derivedMeta, reserveSpace: reserveDerivedMetaSpace } =
      useFieldDerivedMetaContext()
    const hasDerivedMeta = Boolean(derivedMeta?.rows.length) || Boolean(reserveDerivedMetaSpace)
    const inAnatomyRow = useFieldRowParticipation()
    const anatomyGridPlacement = useFieldAnatomyGridPlacement()
    const effectiveRowParticipation = rowParticipation || inAnatomyRow
    const useAnatomy = anatomy || effectiveRowParticipation
    const autoRowIntrinsicSizing = resolveFieldAutoRowIntrinsicSizing(
      width,
      effectiveRowParticipation,
    )

    const value = React.useMemo<FieldContextValue>(
      () => ({
        ...buildFieldRootContextValue({
          controlId,
          error,
          invalid,
          describedByOverride,
          hasRecommendationSummary,
          recommendationSummaryId,
          hint,
          hintPosition,
          hintIcon,
          size,
          controlSize,
          required,
          hasDerivedMeta,
          reserveDerivedMetaSpace,
          labelVisibility,
          autoRowIntrinsicSizing,
        }),
        preserveEmptyAnatomyRegions: effectiveRowParticipation,
      }),
      [
        controlId,
        error,
        invalid,
        describedByOverride,
        hasRecommendationSummary,
        recommendationSummaryId,
        hint,
        hintPosition,
        hintIcon,
        size,
        controlSize,
        required,
        hasDerivedMeta,
        reserveDerivedMetaSpace,
        labelVisibility,
        autoRowIntrinsicSizing,
        effectiveRowParticipation,
      ],
    )

    return (
      <FieldContext.Provider value={value}>
        <div
          ref={ref}
          data-field={name}
          data-field-width={width}
          data-field-anatomy={useAnatomy ? '' : undefined}
          data-field-row-participant={effectiveRowParticipation ? '' : undefined}
          {...fieldPresentationSizeProps(size)}
          className={resolveFieldRootClassName({
            size,
            width,
            anatomy,
            rowParticipation: effectiveRowParticipation,
            className: cn(
              anatomyGridPlacement && width !== 'auto' ? 'min-w-0' : undefined,
              className,
            ),
          })}
          style={{
            ...(anatomyGridPlacement
              ? {
                  gridColumn: anatomyGridPlacement.gridColumn,
                  gridRow: anatomyGridPlacement.gridRow,
                }
              : undefined),
            ...style,
          }}
          {...props}
        >
          {children}
        </div>
      </FieldContext.Provider>
    )
  },
)
FieldRoot.displayName = 'Field.Root'

export type FieldLabelAssociationProps = React.LabelHTMLAttributes<HTMLLabelElement> & {
  /**
   * When false, render a non-associating heading (`<span>`) instead of `<label htmlFor>`.
   * Use for controls that are not labelable (e.g. dialog-trigger buttons) and wire
   * `aria-labelledby` on the control instead.
   */
  associate?: boolean
}

/**
 * Label association only: `<label htmlFor={controlId}>` from `Field.Root`.
 * Stacked typography lives on `Field.Label`. Floating labels reuse this element
 * with their own geometry classes.
 */
export const FieldLabelAssociation = React.forwardRef<HTMLLabelElement, FieldLabelAssociationProps>(
  ({ className, children, associate = true, htmlFor, ...props }, ref) => {
    const { controlId } = useFieldContext('Field.Label')
    if (!associate) {
      return (
        <span ref={ref as React.Ref<HTMLSpanElement>} className={className} {...props}>
          {children}
        </span>
      )
    }
    return (
      <label ref={ref} htmlFor={htmlFor ?? controlId} className={className} {...props}>
        {children}
      </label>
    )
  },
)
FieldLabelAssociation.displayName = 'Field.LabelAssociation'

export type FieldLabelProps = FieldLabelAssociationProps & {
  /** Inline toggle first-line alignment — typography stays on `fieldLabelVariants`. */
  placement?: FieldLabelPlacement
}

const FieldLabel = React.forwardRef<HTMLLabelElement, FieldLabelProps>(
  ({ className, placement, ...props }, ref) => {
    const insideFloatingLabel = useFloatingLabelFieldState()
    useFieldContext('Field.Label')
    if (insideFloatingLabel) {
      throw new Error(
        'Field.Label cannot be rendered inside FloatingLabelField. The composite already labels the control.',
      )
    }
    return (
      <FieldLabelAssociation
        ref={ref}
        className={cn(fieldLabelVariants({ placement }), className)}
        {...props}
      />
    )
  },
)
FieldLabel.displayName = 'Field.Label'

export interface FieldControlProps {
  /** A single form control element; id + aria attributes are injected into it. */
  children: React.ReactElement
}

/**
 * Injects the shared id and aria wiring (`aria-describedby`, `aria-invalid`)
 * into its single control child, sourced from `Field.Root` context — so every
 * control gets consistent labelling and error semantics without per-field props.
 */
function FieldControl({ children }: FieldControlProps) {
  const { controlId, describedBy, hasError, required } = useFieldContext('Field.Control')
  const child = React.Children.only(children) as React.ReactElement<Record<string, unknown>>
  return React.cloneElement(child, {
    id: child.props.id ?? controlId,
    'aria-describedby': child.props['aria-describedby'] ?? describedBy,
    'aria-invalid': child.props['aria-invalid'] ?? (hasError || undefined),
    ...resolveControlRequiredProps(child, required),
  })
}
FieldControl.displayName = 'Field.Control'

interface FieldMessageIds {
  hintId: string
  errorId: string
}

interface FieldHintErrorContent {
  hint?: string
  error?: string
}

export function FieldHintText({
  id,
  children,
  size: sizeProp,
  className,
}: {
  id: string
  children: string
  size?: FieldSize
  className?: string
}) {
  const context = React.useContext(FieldContext)
  const size = sizeProp ?? context?.size ?? 'md'
  const hostSized = Boolean(context) && !sizeProp
  return (
    <span
      id={id}
      className={cn('ui-field-hint', className)}
      {...(hostSized ? {} : fieldPresentationSizeProps(size))}
    >
      {children}
    </span>
  )
}

export function FieldSupportingText({
  id,
  children,
  size: sizeProp,
  className,
}: {
  id: string
  children: string
  size?: FieldSize
  className?: string
}) {
  const context = React.useContext(FieldContext)
  const size = sizeProp ?? context?.size ?? 'md'
  const hostSized = Boolean(context) && !sizeProp
  return (
    <span
      id={id}
      className={cn('ui-field-summary', className)}
      {...(hostSized ? {} : fieldPresentationSizeProps(size))}
    >
      {children}
    </span>
  )
}

export type FieldErrorTextProps = React.HTMLAttributes<HTMLParagraphElement> & {
  id: string
  size?: FieldSize
  children: React.ReactNode
}

export function FieldErrorText({
  id,
  size: _size = 'md',
  className,
  children,
  ...props
}: FieldErrorTextProps) {
  return (
    <p
      id={id}
      role="alert"
      aria-live="polite"
      className={cn('ui-field-error', className)}
      {...props}
    >
      {children}
    </p>
  )
}

/** Hint for below-label placement — stays visible when an error is present. */
export function FieldHintBelowLabel({
  hint,
  hintId,
  size,
  className,
}: Pick<FieldHintErrorContent, 'hint'> &
  Pick<FieldMessageIds, 'hintId'> & { size?: FieldSize; className?: string }) {
  if (!hint) return null
  return (
    <FieldHintText id={hintId} size={size} className={className}>
      {hint}
    </FieldHintText>
  )
}

/** Hint or error after the control. */
export function FieldHintErrorBelowControl({
  hint,
  error,
  hintId,
  errorId,
  size,
}: FieldHintErrorContent & FieldMessageIds & { size?: FieldSize }) {
  if (error) {
    return (
      <FieldErrorText id={errorId} size={size}>
        {error}
      </FieldErrorText>
    )
  }
  if (hint) return <FieldHintText id={hintId}>{hint}</FieldHintText>
  return null
}

export type FieldHintProps = React.HTMLAttributes<HTMLParagraphElement>

function FieldHint({ className, children, ...props }: FieldHintProps) {
  const { hintId, hasError, hasHint, hint, hintPosition, hintIcon } = useFieldContext('Field.Hint')
  if (!hasHint) return null
  if (hasError && hintPosition === 'below-control') return null
  return (
    <p
      id={hintId}
      className={cn(fieldHintPresentationVariants({ withIcon: hintIcon === 'info' }), className)}
      {...props}
    >
      {hintIcon === 'info' ? <Icon name="info" size="xs" /> : null}
      {children ?? hint}
    </p>
  )
}
FieldHint.displayName = 'Field.Hint'

export type FieldErrorProps = React.HTMLAttributes<HTMLParagraphElement>

function FieldError({ className, children, ...props }: FieldErrorProps) {
  const { errorId, hasErrorMessage, error, size } = useFieldContext('Field.Error')
  if (!hasErrorMessage) return null
  const message = children ?? error
  if (message == null || message === '') return null
  return (
    <FieldErrorText id={errorId} size={size} className={className} {...props}>
      {message}
    </FieldErrorText>
  )
}
FieldError.displayName = 'Field.Error'

function FieldDerivedMetaSlot({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  const { derivedMetaId } = useFieldContext('Field.DerivedMeta')
  return <FieldDerivedMeta id={derivedMetaId} className={className} {...props} />
}
FieldDerivedMetaSlot.displayName = 'Field.DerivedMeta'

/**
 * Compound field primitive. Compose the parts directly for bespoke layouts, or
 * use the prop-based wrappers (`TextField`, `SelectField`, …) which assemble
 * these same parts. State (`error`, `hint`, `size`, `required`) lives on
 * `Field.Root`; structure (label, control, messages) is expressed as children.
 */
export const Field = {
  Root: FieldRoot,
  Label: FieldLabel,
  Control: FieldControl,
  Hint: FieldHint,
  DerivedMeta: FieldDerivedMetaSlot,
  Error: FieldError,
}

export type { FieldSize }
