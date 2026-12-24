import type { BuilderGraphChangePresentation } from '@rpg/contracts'
import { Button, Modal, Text } from '@rpg/ui'

export type CharacterBuilderGraphChangeConfirmationModalProps = {
  open: boolean
  presentation: BuilderGraphChangePresentation | null
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

export function CharacterBuilderGraphChangeConfirmationModal({
  open,
  presentation,
  onOpenChange,
  onConfirm,
}: CharacterBuilderGraphChangeConfirmationModalProps) {
  if (!presentation) {
    return null
  }

  return (
    <Modal.Root open={open} onOpenChange={onOpenChange}>
      <Modal.Content size="sm" aria-describedby="character-builder-graph-change-description">
        <Modal.Header headline={presentation.headline} description={presentation.description} />
        <Modal.Body>
          <div id="character-builder-graph-change-description" className="space-y-3">
            {presentation.lossGroups.map((group) => (
              <div key={group.categoryLabel}>
                <Text as="p" variant="supporting">
                  {group.categoryLabel}
                </Text>
                <ul className="list-disc space-y-1 pl-5">
                  {group.lines.map((line, index) => (
                    <li key={`${index}:${line}`}>
                      <Text as="span" variant="body">
                        {line}
                      </Text>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Modal.FooterActions>
            <Button
              data-dialog-initial-focus
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {presentation.cancelLabel}
            </Button>
            <Button variant="primary" type="button" onClick={onConfirm}>
              {presentation.confirmLabel}
            </Button>
          </Modal.FooterActions>
        </Modal.Footer>
      </Modal.Content>
    </Modal.Root>
  )
}
