'use client'

import { isValidElement, useCallback, type ReactElement, type ReactNode } from 'react'

import {
  hasActiveFieldChrome,
  resolveFieldAnatomyWidth,
  type FieldChrome,
} from './field-chrome.variants'
import { FieldChromeShell } from './field-chrome-shell'
import type { FieldControlBand } from './field-control-band.variants'
import { Field, useFieldRootContext, type FieldSize } from './field.client'
import { FieldLayout } from './field-layout'
import type { FieldLabelVisibility } from '../../form/form-heading.lib'
import { FormFieldLabel } from '../../form/presentation/form-field-label.client'
import {
  mapFormLabelPositionToLayout,
  resolveFieldLabelAlignClassName,
  resolveFieldPresentation,
} from './field-row-presentation.lib'
import {
  fieldAnatomyStackVariants,
  fieldInlineControlRowClasses,
  fieldLabelHintStackClasses,
  type FieldHintPosition,
  type FieldLabelPosition,
} from './field.variants'
import type { FieldWidth } from './field-control.variants'
import { cn } from '../../lib/utils'
import type { FieldLayoutRecommendation } from './field-recommendation.types'
import { FieldRecommendationFieldContent } from './field-recommendation-field-content.client'
import { resolveFieldLayoutRecommendation } from './field-recommendation.lib'
import { showOwnedLabelSlot, useOwnedLabelVisibility } from './owned-label-visibility.lib'
import { FieldPresenceProvider } from '../../form/renderers/presence/field-presence-context.client'
import { useFieldPresenceFrame } from '../../form/renderers/presence/use-field-presence-frame.client'
import {
  FieldPresenceFrameEffects,
  useFieldPresenceState,
} from '../../form/renderers/presence/use-field-presence-state.client'
import { buildFieldPresenceRegions } from '../../form/renderers/presence/build-field-presence-regions'
import type { FieldControlRegionParticipation } from './field-region-participation.lib'

export interface FormFieldProps {
  id: string
  label: string
  error?: string
  invalid?: boolean
  describedBy?: string
  hint?: string
  hintPosition?: FieldHintPosition
  /** Info icon rendered inside the hint element. */
  hintIcon?: 'info'
  recommendation?: FieldLayoutRecommendation | null
  /** Optional info-icon content rendered as an `[i]` tooltip beside the label. */
  info?: ReactNode
  required?: boolean
  size?: FieldSize
  controlSize?: FieldSize
  width?: FieldWidth
  /** @default 'visible' */
  labelVisibility?: FieldLabelVisibility
  /** `above` (default) — label over control. `settings` — label + hint left, control right. */
  labelPosition?: FieldLabelPosition | 'inline'
  chrome?: FieldChrome
  /** Default `single-line`. Use `content-sized` for multiline / compound shells. */
  controlBand?: FieldControlBand
  controlParticipation?: FieldControlRegionParticipation
  /**
   * When false, `children` render as-is. Default true wraps them in `Field.Control`
   * on the column, settings, and inline paths. A collapsed presence control stays
   * unwrapped on every path.
   */
  wrapControl?: boolean
  children: ReactElement
}

const labelNode = (label: string, info?: ReactNode, required?: boolean) => {
  if (!label.trim()) return null
  return <FormFieldLabel label={label} info={info} required={required} />
}

/** Column, settings, and inline share this: bare presence controls stay unwrapped. */
function shellControl(node: ReactNode, wrap: boolean): ReactNode {
  if (!wrap || !isValidElement(node)) return node
  return <Field.Control>{node}</Field.Control>
}

function FormFieldSettingsRoot({
  id,
  required,
  error,
  invalid,
  describedBy,
  hint,
  hintPosition,
  hintIcon,
  size,
  controlSize,
  width,
  labelVisibility,
  chrome,
  controlBand,
  headerHasVisibleContent,
  recommendation,
  heading,
  wrapControl,
  children,
}: Omit<FormFieldProps, 'labelPosition' | 'wrapControl' | 'children'> & {
  headerHasVisibleContent: boolean
  recommendation: FieldLayoutRecommendation | null
  heading: ReactNode
  wrapControl: boolean
  children: ReactNode
}) {
  const presentation = resolveFieldPresentation({
    size: size ?? 'md',
    controlSize,
    labelLayout: headerHasVisibleContent ? mapFormLabelPositionToLayout('settings') : 'hidden',
    controlBand,
  })
  const hintBelowControl = Boolean(hint) && (hintPosition ?? 'below-label') === 'below-control'
  const controlNode = shellControl(children, wrapControl)
  const settingsRow = headerHasVisibleContent ? (
    <div
      data-field-align=""
      className={cn(resolveFieldLabelAlignClassName('settings', size ?? 'md'))}
    >
      <div className={presentation.groupClassName}>
        <div className={fieldLabelHintStackClasses}>
          {heading}
          <Field.Hint />
          {recommendation ? (
            <FieldRecommendationFieldContent recommendation={recommendation} />
          ) : null}
        </div>
        <div className={presentation.controlBandClassName}>{controlNode}</div>
      </div>
    </div>
  ) : (
    <>
      <div className={presentation.controlBandClassName}>
        {heading}
        {controlNode}
      </div>
      {hintBelowControl ? <Field.Hint /> : null}
    </>
  )
  const chromedRow = hasActiveFieldChrome(chrome) ? (
    <FieldChromeShell chrome={chrome} size={size}>
      {settingsRow}
      <Field.Error />
    </FieldChromeShell>
  ) : (
    <>
      {settingsRow}
      <Field.Error />
    </>
  )

  return (
    <Field.Root
      id={id}
      error={error}
      invalid={invalid}
      describedBy={describedBy}
      hint={hint}
      hintPosition={hintPosition}
      hintIcon={hintIcon}
      required={required}
      size={size}
      controlSize={controlSize}
      width={width}
      labelVisibility={labelVisibility}
    >
      {chromedRow}
    </Field.Root>
  )
}

function FormFieldInlineBody({
  label,
  info,
  control,
}: {
  label: ReactNode
  info?: ReactNode
  control: ReactNode
}) {
  const visibility = useOwnedLabelVisibility()
  const { hasHint, hintPosition } = useFieldRootContext('FormFieldInlineBody')
  const hintInLabelSlot = hasHint && hintPosition === 'below-label'
  const showLabelSlot = showOwnedLabelSlot({
    labelVisibility: visibility,
    hintInLabelSlot,
    hasInfo: info != null,
  })

  return (
    <>
      {showLabelSlot ? (
        <div className={fieldInlineControlRowClasses}>
          {hintInLabelSlot ? (
            <div className={fieldLabelHintStackClasses}>
              {label}
              <Field.Hint />
            </div>
          ) : (
            label
          )}
          {control}
        </div>
      ) : (
        <>
          {label}
          <div className={fieldInlineControlRowClasses}>{control}</div>
        </>
      )}
      {hintPosition === 'below-control' ? <Field.Hint /> : null}
    </>
  )
}

function composeControl(
  regions: ReturnType<typeof buildFieldPresenceRegions>,
  wrapControl: boolean,
  size: FieldSize,
): { node: ReactNode; wrap: boolean } {
  if (!regions.sourcePreview) {
    return { node: regions.control, wrap: regions.bareControl ? false : wrapControl }
  }
  return {
    wrap: false,
    node: (
      <div className={fieldAnatomyStackVariants({ size })}>
        {regions.sourcePreview}
        {wrapControl && !regions.bareControl ? (
          <Field.Control>{regions.control as ReactElement}</Field.Control>
        ) : (
          regions.control
        )}
      </div>
    ),
  }
}

/**
 * Prop-based shim over the compound `Field`: label (+ optional `[i]` info
 * tooltip), a single control, and inline hint/error. Column, settings, and
 * inline rows all take region nodes from `buildFieldPresenceRegions`.
 */
export function FormField({
  id,
  label,
  error,
  invalid,
  describedBy,
  hint,
  hintPosition,
  hintIcon,
  recommendation,
  info,
  required,
  size = 'md',
  controlSize,
  width,
  labelVisibility = 'visible',
  labelPosition = 'above',
  chrome,
  controlBand = 'single-line',
  controlParticipation,
  wrapControl = true,
  children,
}: FormFieldProps) {
  const frame = useFieldPresenceFrame()
  const presence = useFieldPresenceState(frame)
  const resetManualOpen = useCallback(() => {
    presence.closeManual()
  }, [presence.closeManual])
  const onRemoved = useCallback(() => {
    presence.closeManual()
    presence.holdClosed()
  }, [presence.closeManual, presence.holdClosed])
  const rootWidth = resolveFieldAnatomyWidth(width, chrome)
  const resolvedRecommendation = resolveFieldLayoutRecommendation(hintPosition, recommendation)
  const hintInHeader = Boolean(hint) && (hintPosition ?? 'below-label') !== 'below-control'
  const ownedLabel = labelNode(label, info, required)
  const regions = buildFieldPresenceRegions({
    label: ownedLabel,
    control: children,
    presence,
    controlId: id,
    presentationSize: size,
    actionSize: controlSize ?? size,
  })
  const composed = composeControl(regions, wrapControl, size)
  const showMessageRegion = !presence.active || presence.open || Boolean(presence.chrome?.labeled)
  const headerHasVisibleContent =
    showOwnedLabelSlot({
      labelVisibility,
      hintInLabelSlot: hintInHeader,
      hasInfo: Boolean(info),
    }) || Boolean(resolvedRecommendation)

  const shell = (
    <>
      {frame ? (
        <FieldPresenceFrameEffects
          frame={frame}
          confirmRef={presence.confirmRef}
          onResetManualOpen={resetManualOpen}
          onRemoved={onRemoved}
        />
      ) : null}
      {labelPosition === 'settings' ? (
        <FormFieldSettingsRoot
          id={id}
          label={label}
          error={error}
          invalid={invalid}
          describedBy={describedBy}
          hint={showMessageRegion ? hint : undefined}
          hintPosition={hintPosition}
          hintIcon={hintIcon}
          info={info}
          required={required}
          size={size}
          controlSize={controlSize}
          width={rootWidth}
          labelVisibility={labelVisibility}
          chrome={chrome}
          controlBand={controlBand}
          headerHasVisibleContent={headerHasVisibleContent}
          recommendation={resolvedRecommendation}
          heading={regions.label}
          wrapControl={composed.wrap}
        >
          {composed.node}
        </FormFieldSettingsRoot>
      ) : labelPosition === 'inline' && !presence.active ? (
        (() => {
          const layoutChrome = hasActiveFieldChrome(chrome) ? undefined : chrome
          const inlineRoot = (
            <Field.Root
              id={id}
              error={error}
              invalid={invalid}
              describedBy={describedBy}
              hint={showMessageRegion ? hint : undefined}
              hintPosition={hintPosition}
              required={required}
              width={rootWidth}
              size={size}
              controlSize={controlSize}
              labelVisibility={labelVisibility}
              anatomy
            >
              <FieldLayout
                label={regions.label}
                control={composed.node}
                wrapControl={composed.wrap}
                chrome={layoutChrome}
                size={size}
                controlSize={controlSize}
                controlBand={controlBand}
                controlParticipation={controlParticipation}
                showMessageRegion={showMessageRegion}
                labelLayout={mapFormLabelPositionToLayout(labelPosition)}
              />
            </Field.Root>
          )
          return hasActiveFieldChrome(chrome) ? (
            <FieldChromeShell chrome={chrome} size={size}>
              {inlineRoot}
            </FieldChromeShell>
          ) : (
            inlineRoot
          )
        })()
      ) : labelPosition === 'inline' ? (
        <Field.Root
          id={id}
          error={error}
          invalid={invalid}
          describedBy={describedBy}
          hint={showMessageRegion ? hint : undefined}
          hintPosition={hintPosition}
          required={required}
          width={rootWidth}
          size={size}
          controlSize={controlSize}
          labelVisibility={labelVisibility}
        >
          {hasActiveFieldChrome(chrome) ? (
            <FieldChromeShell chrome={chrome} size={size}>
              <FormFieldInlineBody
                label={regions.label}
                info={info}
                control={shellControl(composed.node, composed.wrap)}
              />
              <Field.Error />
            </FieldChromeShell>
          ) : (
            <>
              <FormFieldInlineBody
                label={regions.label}
                info={info}
                control={shellControl(composed.node, composed.wrap)}
              />
              <Field.Error />
            </>
          )}
        </Field.Root>
      ) : (
        (() => {
          const layoutChrome = hasActiveFieldChrome(chrome) ? undefined : chrome
          const columnRoot = (
            <Field.Root
              id={id}
              error={error}
              invalid={invalid}
              describedBy={describedBy}
              hint={showMessageRegion ? hint : undefined}
              hintPosition={hintPosition}
              hintIcon={hintIcon}
              required={required}
              size={size}
              controlSize={controlSize}
              width={rootWidth}
              labelVisibility={labelVisibility}
              anatomy
            >
              <FieldLayout
                recommendation={recommendation}
                label={regions.label}
                control={composed.node}
                wrapControl={composed.wrap}
                chrome={layoutChrome}
                size={size}
                controlSize={controlSize}
                controlBand={controlBand}
                controlParticipation={controlParticipation}
                showMessageRegion={showMessageRegion}
              />
            </Field.Root>
          )
          return hasActiveFieldChrome(chrome) ? (
            <FieldChromeShell chrome={chrome} size={size}>
              {columnRoot}
            </FieldChromeShell>
          ) : (
            columnRoot
          )
        })()
      )}
    </>
  )

  return <FieldPresenceProvider value={undefined}>{shell}</FieldPresenceProvider>
}
