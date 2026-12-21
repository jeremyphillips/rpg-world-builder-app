'use client'
import { Icon } from '../icon/icon'

import { useTheme } from '../../providers/theme-provider.client'
import { MenuToggleLayout } from '../popover/menu-toggle-layout.client'

/**
 * Self-contained dark/light mode toggle for use in nav menus and toolbars.
 * Reads and writes the current theme via `useTheme()` — requires a `ThemeProvider`
 * ancestor (or falls back gracefully to light mode when absent).
 */
export function ThemeSwitch() {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <MenuToggleLayout
      label="Dark mode"
      checked={isDark}
      onCheckedChange={() => toggleTheme()}
      icon={
        isDark ? (
          <Icon name="moon" size="lg" className="text-muted-foreground" />
        ) : (
          <Icon name="sun" size="lg" className="text-muted-foreground" />
        )
      }
      switchAriaLabel={isDark ? 'Disable dark mode' : 'Enable dark mode'}
    />
  )
}
