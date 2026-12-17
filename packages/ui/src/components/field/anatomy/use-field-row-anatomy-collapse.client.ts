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

    const readConstraintWidth = (target: HTMLElement) => {
      let ancestor: HTMLElement | null = target.parentElement
      let constraint = Infinity
      while (ancestor) {
        if (getComputedStyle(ancestor).display !== 'contents') {
          const width = ancestor.clientWidth
          if (width > 0) {
            constraint = Math.min(constraint, width)
          }
        }
        ancestor = ancestor.parentElement
      }
      if (constraint !== Infinity) {
        return constraint
      }
      return target.getBoundingClientRect().width
    }

    const update = () => {
      setCollapsed(readConstraintWidth(element) < collapseMinWidth)
    }

    const observer = new ResizeObserver(() => {
      update()
    })
    observer.observe(element)
    const parent = element.parentElement
    if (parent) {
      observer.observe(parent)
    }
    update()
    return () => observer.disconnect()
  }, [collapseMinWidth])

  return {
    ref,
    collapsed,
    'data-field-row-collapsed': collapsed ? '' : undefined,
  }
}
