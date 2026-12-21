import { Icon } from '../../../icon/icon'
import { useState } from 'react'
import { action } from 'storybook/actions'
import type { Meta, StoryObj } from '@storybook/react-vite'

import { Modal } from '../modal.client'
import { Button } from '../../../button/button.client'
import { IconContainer } from '../../../icon/icon-container.client'
import { ConfirmDialog } from '../confirm-dialog.client'
import { Input } from '../../../field/primitives/input/input.client'
import { DialogPanelScrollRegion } from '../../panel/dialog-panel-scroll-region.client'
import { useModal } from '../../../../hooks/use-modal'

const meta = {
  title: 'Primitives/Modal',
  component: Modal.Content,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Modal.Content>

export default meta
type Story = StoryObj<typeof meta>

/** Trigger-driven modal with header, body, and footer buttons. */
export const Basic: Story = {
  render: () => (
    <Modal.Root>
      <Modal.Trigger asChild>
        <Button variant="primary">Open modal</Button>
      </Modal.Trigger>
      <Modal.Content>
        <Modal.Header
          headline="Invite a player"
          description="They'll receive an email with a link to join the campaign."
        />
        <Modal.Body>Players you invite can view and edit shared session notes.</Modal.Body>
        <Modal.Footer>
          <Modal.FooterActions>
            <Modal.Close asChild>
              <Button variant="outline">Cancel</Button>
            </Modal.Close>
            <Modal.Close asChild>
              <Button variant="primary">Send invite</Button>
            </Modal.Close>
          </Modal.FooterActions>
        </Modal.Footer>
      </Modal.Content>
    </Modal.Root>
  ),
}

/** Header with a decorative lead icon beside the title stack. */
export const LeadIcon: Story = {
  render: () => (
    <Modal.Root>
      <Modal.Trigger asChild>
        <Button variant="primary">Open modal</Button>
      </Modal.Trigger>
      <Modal.Content size="lg">
        <Modal.Header
          leadIcon={
            <IconContainer size="md">
              <Icon name="book-open" size="2xl" />
            </IconContainer>
          }
          headline="Edit spellbook acquisition"
          description="Define how this class adds spells to its spellbook."
        />
        <Modal.Body>Lead icon ownership lives on DialogPanelHeader.</Modal.Body>
        <Modal.Footer>
          <Modal.FooterActions>
            <Modal.Close asChild>
              <Button variant="outline">Cancel</Button>
            </Modal.Close>
            <Button variant="primary">Save</Button>
          </Modal.FooterActions>
        </Modal.Footer>
      </Modal.Content>
    </Modal.Root>
  ),
}

/** The `sm` / `md` / `lg` width presets. */
export const Sizes: StoryObj = {
  render: () => (
    <div className="flex gap-2">
      {(['sm', 'md', 'lg'] as const).map((size) => (
        <Modal.Root key={size}>
          <Modal.Trigger asChild>
            <Button variant="outline">{size}</Button>
          </Modal.Trigger>
          <Modal.Content size={size}>
            <Modal.Header headline={`Size: ${size}`} description="The panel caps at this width." />
            <Modal.Body>Resize the viewport to see the responsive base width.</Modal.Body>
            <Modal.Footer>
              <Modal.FooterActions>
                <Modal.Close asChild>
                  <Button variant="primary">Done</Button>
                </Modal.Close>
              </Modal.FooterActions>
            </Modal.Footer>
          </Modal.Content>
        </Modal.Root>
      ))}
    </div>
  ),
}

/** Promise-based confirm/cancel driven by `useModal`. */
export const ConfirmCancel: StoryObj = {
  render: () => {
    const modal = useModal()
    return (
      <>
        <Button variant="destructive" onClick={async () => action('result')(await modal.confirm())}>
          Delete campaign
        </Button>
        <Modal.Root open={modal.open} onOpenChange={modal.onOpenChange}>
          <Modal.Content size="sm">
            <Modal.Header headline="Delete campaign?" description="This cannot be undone." />
            <Modal.Body>All sessions and notes will be permanently removed.</Modal.Body>
            <Modal.Footer>
              <Modal.FooterActions>
                <Button variant="outline" onClick={modal.handleCancel}>
                  Cancel
                </Button>
                <Button variant="destructive" onClick={modal.handleConfirm}>
                  Delete
                </Button>
              </Modal.FooterActions>
            </Modal.Footer>
          </Modal.Content>
        </Modal.Root>
      </>
    )
  },
}

/** Cannot be dismissed by overlay click or Escape — only the explicit action closes it. */
export const NonDismissable: StoryObj = {
  render: () => (
    <Modal.Root>
      <Modal.Trigger asChild>
        <Button variant="primary">Start import</Button>
      </Modal.Trigger>
      <Modal.Content closeOnOutsideClick={false} closeOnEscape={false}>
        <Modal.Header
          headline="Importing…"
          description="Don't close this window until it finishes."
        />
        <Modal.Body>Overlay clicks and the Escape key are disabled while this is open.</Modal.Body>
        <Modal.Footer>
          <Modal.FooterActions>
            <Modal.Close asChild>
              <Button variant="primary">Finish</Button>
            </Modal.Close>
          </Modal.FooterActions>
        </Modal.Footer>
      </Modal.Content>
    </Modal.Root>
  ),
}

/**
 * Guarded close: once the field is dirty, dismissing the modal (Esc, overlay, or
 * the X button) asks for confirmation via a `ConfirmDialog` instead of closing.
 */
export const GuardedClose: StoryObj = {
  render: () => {
    const [value, setValue] = useState('')
    const modal = useModal({ shouldConfirmClose: value.length > 0 })
    return (
      <>
        <Button variant="primary" onClick={modal.openModal}>
          Edit name
        </Button>
        <Modal.Root open={modal.open} onOpenChange={modal.onOpenChange}>
          <Modal.Content size="sm">
            <Modal.Header headline="Edit campaign" description="Type to make the form dirty." />
            <Modal.Body>
              <Input
                aria-label="Campaign name"
                placeholder="Campaign name"
                value={value}
                onChange={(event) => setValue(event.target.value)}
              />
            </Modal.Body>
            <Modal.Footer>
              <Modal.FooterActions>
                <Button variant="outline" onClick={modal.requestClose}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    setValue('')
                    modal.closeModal()
                  }}
                >
                  Save
                </Button>
              </Modal.FooterActions>
            </Modal.Footer>
          </Modal.Content>
        </Modal.Root>
        <ConfirmDialog
          open={modal.confirmingClose}
          onOpenChange={(next) => !next && modal.cancelClose()}
          headline="Discard changes?"
          confirmLabel="Discard"
          cancelLabel="Keep editing"
          confirmVariant="destructive"
          onConfirm={() => {
            setValue('')
            modal.confirmCloseAndExit()
          }}
          onCancel={modal.cancelClose}
        />
      </>
    )
  },
}

/** Long body content scrolls inside the height-capped panel; header/footer stay pinned. */
export const LongContent: StoryObj = {
  render: () => (
    <Modal.Root>
      <Modal.Trigger asChild>
        <Button variant="primary">Open changelog</Button>
      </Modal.Trigger>
      <Modal.Content>
        <Modal.Header headline="Changelog" description="Everything new in this release." />
        <Modal.Body>
          {Array.from({ length: 30 }, (_, i) => (
            <p key={i} className="mb-3">
              Entry {i + 1}: a notable change shipped in this version of the world builder.
            </p>
          ))}
        </Modal.Body>
        <Modal.Footer>
          <Modal.FooterActions>
            <Modal.Close asChild>
              <Button variant="primary">Close</Button>
            </Modal.Close>
          </Modal.FooterActions>
        </Modal.Footer>
      </Modal.Content>
    </Modal.Root>
  ),
}

function StableLayoutDemo({ stableSize }: { stableSize?: 'default' | 'tall' }) {
  return (
    <Modal.Root>
      <Modal.Trigger asChild>
        <Button variant="primary">
          {stableSize === 'tall' ? 'Open tall stable' : 'Open stable'}
        </Button>
      </Modal.Trigger>
      <Modal.Content layout="stable" stableSize={stableSize}>
        <Modal.Header
          headline="Create workflow"
          description="Header and footer stay pinned; the inner region scrolls."
        />
        <Modal.Body stableBody>
          <DialogPanelScrollRegion inset="innerLeading">
            {Array.from({ length: 24 }, (_, i) => (
              <p key={i} className="mb-3">
                Section {i + 1}: form fields and relationship drafts scroll here without a second
                scrollbar on the shell.
              </p>
            ))}
          </DialogPanelScrollRegion>
        </Modal.Body>
        <Modal.Footer>
          <Modal.FooterActions>
            <Modal.Close asChild>
              <Button variant="outline">Cancel</Button>
            </Modal.Close>
            <Button variant="primary">Create</Button>
          </Modal.FooterActions>
        </Modal.Footer>
      </Modal.Content>
    </Modal.Root>
  )
}

/** Default stable shell geometry with pinned header/footer and inner scroll. */
export const StableDefault: StoryObj = {
  render: () => <StableLayoutDemo />,
}

/** Taller stable shell for multi-step create workflows. */
export const StableTall: StoryObj = {
  render: () => <StableLayoutDemo stableSize="tall" />,
}
