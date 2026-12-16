import type { ComponentProps, ReactElement } from 'react'

/**
 * A native `<legend>` whose children are **naming-only** (label text, required marker,
 * non-interactive accessories). Hints, errors, and focusable controls belong on fieldset
 * siblings — see [fieldset legend contract](../../../docs/forms/fieldset-legend-contract.md).
 */
export type FieldsetLegendNamingElement = ReactElement<ComponentProps<'legend'>, 'legend'>
