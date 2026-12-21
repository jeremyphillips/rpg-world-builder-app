import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { Button } from '../../../button/button.client'
import { ConfirmDialog } from '../../modal/confirm-dialog.client'
import { DialogPanelHeader } from '../dialog-parts.client'
import {
  dialogPanelHeaderHeadlineStackClasses,
  dialogPanelHeaderLeadRowClasses,
} from '../dialog-panel.variants'
import { headingVariants } from '../../../typography/heading.variants'
import { IconContainer } from '../../../icon/icon-container.client'
import { Modal } from '../../modal/modal.client'
import { Sheet } from '../../sheet/sheet.client'

const typographyRolesCss = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '../../../../styles/tokens/typography-roles.css'),
  'utf8',
)
const typographyUtilitiesCss = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '../../../../styles/typography.utilities.css'),
  'utf8',
)
const dialogTitleSourceCss = `${typographyRolesCss}\n${typographyUtilitiesCss}`

describe('dialog title typography ownership', () => {
  it('maps dialogTitle to the shared responsive utility', () => {
    expect(headingVariants({ variant: 'dialogTitle' })).toBe('heading-style-dialog-title')
  })

  it('uses standard heading weight for section and sheet section titles', () => {
    expect(dialogTitleSourceCss).toMatch(
      /@utility heading-style-section \{[\s\S]*?font-weight: var\(--font-weight-heading\)/,
    )
    expect(dialogTitleSourceCss).toMatch(
      /@utility heading-style-sheet-section \{[\s\S]*?font-weight: var\(--font-weight-heading\)/,
    )
    expect(dialogTitleSourceCss).not.toContain('--font-weight-heading-section')
  })

  it('defines dialogTitle as 18px base with 20px from the md breakpoint', () => {
    expect(dialogTitleSourceCss).toMatch(/--text-heading-dialog-title:\s*var\(--text-lg\)/)
    expect(dialogTitleSourceCss).toMatch(/--text-heading-dialog-title-md:\s*var\(--text-xl\)/)
    expect(dialogTitleSourceCss).toMatch(
      /@utility heading-style-dialog-title \{[\s\S]*?@variant md \{[\s\S]*?--text-heading-dialog-title-md/,
    )
  })

  it('defaults DialogPanelHeader to dialogTitle', async () => {
    const user = userEvent.setup()
    render(
      <Modal.Root>
        <Modal.Trigger asChild>
          <Button variant="primary">Open</Button>
        </Modal.Trigger>
        <Modal.Content>
          <DialogPanelHeader headline="Panel title" />
          <Modal.Body>Body</Modal.Body>
        </Modal.Content>
      </Modal.Root>,
    )
    await user.click(screen.getByRole('button', { name: 'Open' }))
    expect(await screen.findByText('Panel title')).toHaveClass('heading-style-dialog-title')
  })

  it('lets Modal.Header inherit the shared DialogPanelHeader default', async () => {
    const user = userEvent.setup()
    render(
      <Modal.Root>
        <Modal.Trigger asChild>
          <Button variant="primary">Open</Button>
        </Modal.Trigger>
        <Modal.Content>
          <Modal.Header headline="Invite a player" />
          <Modal.Body>Body</Modal.Body>
        </Modal.Content>
      </Modal.Root>,
    )
    await user.click(screen.getByRole('button', { name: 'Open' }))
    expect(await screen.findByText('Invite a player')).toHaveClass('heading-style-dialog-title')
  })

  it('lets Sheet.Header inherit the same shared default without injecting sheetTitle', async () => {
    const user = userEvent.setup()
    render(
      <Sheet.Root>
        <Sheet.Trigger asChild>
          <Button variant="primary">Open sheet</Button>
        </Sheet.Trigger>
        <Sheet.Content>
          <Sheet.Header headline="Edit entry" />
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet.Root>,
    )
    await user.click(screen.getByRole('button', { name: 'Open sheet' }))
    const headline = await screen.findByText('Edit entry')
    expect(headline).toHaveClass('heading-style-dialog-title')
    expect(headline).not.toHaveClass('heading-style-sheet-title')
  })

  it('still allows explicit headlineClassName overrides', async () => {
    const user = userEvent.setup()
    render(
      <Modal.Root>
        <Modal.Trigger asChild>
          <Button variant="primary">Open</Button>
        </Modal.Trigger>
        <Modal.Content>
          <Modal.Header
            headline="Compact title"
            headlineClassName={headingVariants({ variant: 'card' })}
          />
          <Modal.Body>Body</Modal.Body>
        </Modal.Content>
      </Modal.Root>,
    )
    await user.click(screen.getByRole('button', { name: 'Open' }))
    const headline = await screen.findByText('Compact title')
    expect(headline).toHaveClass('heading-style-card')
    expect(headline).not.toHaveClass('heading-style-dialog-title')
  })

  it('renders Modal.Header leadIcon beside the title stack', async () => {
    const user = userEvent.setup()
    render(
      <Modal.Root>
        <Modal.Trigger asChild>
          <Button variant="primary">Open lead icon</Button>
        </Modal.Trigger>
        <Modal.Content>
          <Modal.Header
            leadIcon={
              <IconContainer>
                <span data-testid="lead-icon">★</span>
              </IconContainer>
            }
            headline="Edit spellbook acquisition"
            description="Define how this class adds spells to its spellbook."
          />
          <Modal.Body>Body</Modal.Body>
        </Modal.Content>
      </Modal.Root>,
    )
    await user.click(screen.getByRole('button', { name: 'Open lead icon' }))
    const leadIcon = await screen.findByTestId('lead-icon')
    expect(
      leadIcon.closest(`.${dialogPanelHeaderLeadRowClasses.split(' ').join('.')}`),
    ).toBeTruthy()
    expect(
      screen.getByText('Define how this class adds spells to its spellbook.').parentElement,
    ).toHaveClass(...dialogPanelHeaderHeadlineStackClasses.split(/\s+/))
  })

  it('keeps ConfirmDialog on the compact confirmDialogTitle style', () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={() => undefined}
        headline="Delete campaign?"
        onConfirm={() => undefined}
      />,
    )
    expect(screen.getByText('Delete campaign?')).toHaveClass('heading-style-confirm-dialog-title')
    expect(screen.getByText('Delete campaign?')).not.toHaveClass('heading-style-dialog-title')
  })
})
