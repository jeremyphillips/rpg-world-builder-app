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
import type { FieldLabelVisibility } from '../../../form/form-heading.lib'
import { FormFieldLabel } from '../../../form/presentation/form-field-label.client'
import {
  mapFormLabelPositionToLayout,
  resolveFieldLabelAlignClassName,
  resolveFieldPresentation,
} from '../groups/field-row-presentation.lib'
import {
  fieldAnatomyStackVariants,
  fieldInlineControlRowClasses,
  fieldLabelHintStackClasses,
  type FieldHintPosition,
  type FieldLabelPosition,
} from './field.variants'
import type { FieldWidth } from './field-control.variants'
import { cn } from '../../../lib/utils'
import type { FieldLayoutRecommendation } from './field-recommendation.types'
import { resolveRecommendationSummaryA11y } from './field-recommendation.lib'
import { FieldRecommendationFieldContent } from './field-recommendation-field-content.client'
import { resolveFieldLayoutRecommendation } from './field-recommendation.lib'
import { showOwnedLabelSlot, useOwnedLabelVisibility } from './owned-label-visibility.lib'
import { FieldPresenceProvider } from '../../../form/renderers/presence/field-presence-context.client'
import { useFieldPresenceFrame } from '../../../form/renderers/presence/use-field-presence-frame.client'
import {
  FieldPresenceFrameEffects,
  useFieldPresenceState,
} from '../../../form/renderers/presence/use-field-presence-state.client'
import {
  buildFieldPresenceRegions,
  FieldPresenceHeadingLabel,
} from '../../../form/renderers/presence/build-field-presence-regions'
import { FieldControlRegionParticipationMount } from './field-control-region-participation.client'
import type { FieldControlRegionParticipation } from './field-region-participation.lib'

type FormFieldPropsShared = {
  id: string
  label: string
  labelActions?: ReactNode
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
  /**
   * When false, `children` render as-is. Default true wraps them in `Field.Control`
   * on the column, settings, and inline paths. A collapsed presence control stays
   * unwrapped on every path.
   */
  wrapControl?: boolean
}

export type FormFieldProps =
  | (FormFieldPropsShared & {
      controlParticipation?: { kind: 'interactive'; band?: FieldControlBand }
      children: ReactElement
    })
  | (FormFieldPropsShared & {
      controlParticipation: { kind: 'absent' }
      children?: never
    })
  | (FormFieldPropsShared & {
      controlParticipation: { kind: 'copyOnly'; node: ReactNode }
      children?: never
    })
  | (FormFieldPropsShared & {
      controlParticipation: { kind: 'semanticOnly'; node: ReactNode }
      children?: never
    })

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
  controlBand = 'single-line',
  headerHasVisibleContent,
  recommendation,
  recommendationSummaryA11y,
  heading,
  wrapControl,
  children,
  controlParticipation,
}: Omit<FormFieldPropsShared, 'labelPosition'> & {
  headerHasVisibleContent: boolean
  recommendation: FieldLayoutRecommendation | null
  recommendationSummaryA11y: ReturnType<typeof resolveRecommendationSummaryA11y>
  heading: ReactNode
  wrapControl: boolean
  children: ReactNode
  controlParticipation?: FieldControlRegionParticipation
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
            <FieldRecommendationFieldContent
              recommendation={recommendation}
              summaryId={recommendationSummaryA11y.recommendationSummaryId}
            />
          ) : null}
        </div>
        <FieldControlRegionParticipationMount
          surface="band"
          participation={controlParticipation}
          controlBand={controlBand}
          control={controlNode}
          wrapControl={false}
          controlBandClassName={presentation.controlBandClassName}
        />
      </div>
    </div>
  ) : (
    <>
      <FieldControlRegionParticipationMount
        surface="band"
        participation={controlParticipation}
        controlBand={controlBand}
        control={
          <>
            {heading}
            {controlNode}
          </>
        }
        wrapControl={false}
        controlBandClassName={presentation.controlBandClassName}
      />
      {hintBelowControl ? <Field.Hint /> : null}
    </>
  )
  const settingsBody = (
    <>
      {settingsRow}
      <Field.Error />
    </>
  )

  const settingsRoot = (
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
      {...recommendationSummaryA11y}
    >
      {settingsBody}
    </Field.Root>
  )

  return hasActiveFieldChrome(chrome) ? (
    <FieldChromeShell chrome={chrome} size={size}>
      {settingsRoot}
    </FieldChromeShell>
  ) : (
    settingsRoot
  )
}

function FormFieldInlineBody({
  label,
  info,
  control,
  controlBand,
  wrapControl,
  size,
  controlParticipation,
}: {
  label: ReactNode
  info?: ReactNode
  control: ReactNode
  controlBand: FieldControlBand
  wrapControl: boolean
  size: FieldSize
  controlParticipation?: FieldControlRegionParticipation
}) {
  const visibility = useOwnedLabelVisibility()
  const { hasHint, hintPosition } = useFieldRootContext('FormFieldInlineBody')
  const hintInLabelSlot = hasHint && hintPosition === 'below-label'
  const showLabelSlot = showOwnedLabelSlot({
    labelVisibility: visibility,
    hintInLabelSlot,
    hasInfo: info != null,
  })

  const presentation = resolveFieldPresentation({
    size,
    labelLayout: showLabelSlot ? 'inline' : 'hidden',
    controlBand,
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
          <FieldControlRegionParticipationMount
            surface="band"
            participation={controlParticipation}
            controlBand={controlBand}
            control={control}
            wrapControl={wrapControl}
            controlBandClassName={presentation.controlBandClassName}
          />
        </div>
      ) : (
        <>
          {label}
          <div className={fieldInlineControlRowClasses}>
            <FieldControlRegionParticipationMount
              surface="band"
              participation={controlParticipation}
              controlBand={controlBand}
              control={control}
              wrapControl={wrapControl}
              controlBandClassName={presentation.controlBandClassName}
            />
          </div>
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
function composeFieldLabel(
  label: ReactNode,
  labelActions: ReactNode | undefined,
  size: FieldSize,
): ReactNode {
  if (!labelActions) return label
  return <FieldPresenceHeadingLabel size={size} nameCluster={label} actions={labelActions} />
}

export function FormField({
  id,
  label,
  labelActions,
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
  const recommendationSummaryA11y = resolveRecommendationSummaryA11y(id, resolvedRecommendation)
  const hintInHeader = Boolean(hint) && (hintPosition ?? 'below-label') !== 'below-control'
  const baseLabel = labelNode(label, info, required)
  const presenceControl =
    controlParticipation?.kind === 'absent' ||
    controlParticipation?.kind === 'copyOnly' ||
    controlParticipation?.kind === 'semanticOnly'
      ? null
      : (children ?? null)
  const regions = buildFieldPresenceRegions({
    label: presence.active ? baseLabel : composeFieldLabel(baseLabel, labelActions, size),
    control: presenceControl,
    presence,
    controlId: id,
    labelActions: presence.active ? labelActions : undefined,
    presentationSize: size,
    actionSize: controlSize ?? size,
  })
  const composed = composeControl(regions, wrapControl, size)
  const layoutControlParticipation =
    presence.active &&
    regions.bareControl &&
    regions.control != null &&
    controlParticipation?.kind === 'absent'
      ? ({ kind: 'interactive', band: controlBand } as const)
      : controlParticipation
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
          recommendationSummaryA11y={recommendationSummaryA11y}
          heading={regions.label}
          wrapControl={composed.wrap}
          controlParticipation={layoutControlParticipation}
        >
          {composed.node}
        </FormFieldSettingsRoot>
      ) : labelPosition === 'inline' && !presence.active ? (
        (() => {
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
              {...recommendationSummaryA11y}
            >
              <FieldLayout
                recommendation={resolvedRecommendation}
                label={regions.label}
                control={composed.node}
                wrapControl={composed.wrap}
                size={size}
                controlSize={controlSize}
                controlBand={controlBand}
                controlParticipation={layoutControlParticipation}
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
        (() => {
          const inlineBody = (
            <>
              <FormFieldInlineBody
                label={regions.label}
                info={info}
                control={shellControl(composed.node, composed.wrap)}
                controlBand={controlBand}
                wrapControl={composed.wrap}
                size={size}
                controlParticipation={layoutControlParticipation}
              />
              <Field.Error />
            </>
          )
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
              {...recommendationSummaryA11y}
            >
              {inlineBody}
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
      ) : (
        (() => {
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
              {...recommendationSummaryA11y}
            >
              <FieldLayout
                recommendation={resolvedRecommendation}
                label={regions.label}
                control={composed.node}
                wrapControl={composed.wrap}
                size={size}
                controlSize={controlSize}
                controlBand={controlBand}
                controlParticipation={layoutControlParticipation}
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
