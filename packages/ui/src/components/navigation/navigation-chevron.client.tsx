import { cn } from '../../lib/utils'
import { Icon } from '../icon/icon'

export type NavigationChevronSize = 'md' | 'lg'

export type NavigationChevronDirection = 'left' | 'right'

export type NavigationChevronProps = {
  className?: string
  /** Glyph step — `md` for card/destination rows, `lg` for compact list rows. */
  size?: NavigationChevronSize
  direction?: NavigationChevronDirection
}

/** Decorative trailing chevron for navigable surfaces (card, destination, list drill-in). */
export function NavigationChevron({
  className,
  size = 'md',
  direction = 'right',
}: NavigationChevronProps) {
  const iconName = direction === 'left' ? 'chevron-left' : 'chevron-right'
  return (
    <span className={cn('ui-nav-chevron', className)} aria-hidden>
      <Icon name={iconName} size={size} className="shrink-0" />
    </span>
  )
}
