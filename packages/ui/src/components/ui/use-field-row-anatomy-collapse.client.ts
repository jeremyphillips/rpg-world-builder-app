'use client'

import * as React from 'react'

/** Observes anatomy-row width and toggles collapse when below the token-derived minimum. */
export function useFieldRowAnatomyCollapse(collapseMinWidth: number) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [collapsed, setCollapsed] = React.useState(() => collapseMinWidth > 0)

  React.useLayoutEffect(() => {
    const element = ref.current
    if (!element || collapseMinWidth <= 0) {
      setCollapsed(false)
      return
    }

    const update = (width: number) => {
      setCollapsed(width < collapseMinWidth)
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      update(entry?.contentRect.width ?? element.getBoundingClientRect().width)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [collapseMinWidth])

  return {
    ref,
    'data-field-row-collapsed': collapsed ? '' : undefined,
  }
}
