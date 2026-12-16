/**
 * @vitest-environment jsdom
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { InlineMetadata } from '../../typography/inline-metadata'
import { MetadataList } from '../metadata-list'
import { standaloneTextActionClasses } from '../../typography/text-action/text-action.variants'

describe('MetadataList', () => {
  it('aligns labels and values without colons', () => {
    const { container } = render(
      <MetadataList
        items={[
          { label: 'Level', value: '1st' },
          { label: 'School', value: 'Enchantment' },
        ]}
      />,
    )

    expect(screen.getByText('Level').tagName).toBe('DT')
    expect(screen.getByText('1st').tagName).toBe('DD')
    const list = screen.getByText('Level').closest('dl')
    expect(list).toHaveClass(
      'ui-metadata-list',
      'ui-metadata-list--default',
      'ui-metadata-list--gap-md',
      'ui-metadata-list--track-content',
      'ui-metadata-list--emphasis-label',
      'ui-metadata-list--ruled',
      'ui-border--subtle',
    )
    expect(screen.getByText('Level')).toHaveClass('ui-metadata-list__label')
    expect(screen.getByText('1st')).toHaveClass('ui-metadata-list__value')
    expect(screen.getByText('1st')).not.toHaveClass('text-right')
    expect(container).not.toHaveTextContent('Level:')
    expect(container).not.toHaveTextContent('School:')
    expect(
      [...(list?.children ?? [])].every(
        (child) => child.tagName === 'DT' || child.tagName === 'DD',
      ),
    ).toBe(true)
  })

  it('applies relaxed row gap when rowGap is md', () => {
    render(<MetadataList rowGap="md" divider={false} items={[{ label: 'Level', value: '1st' }]} />)

    expect(screen.getByText('Level').closest('dl')).toHaveClass('ui-metadata-list--row-gap-md')
  })

  it('forwards aria-labelledby and keeps inline metadata actions inside one dd', () => {
    render(
      <MetadataList
        aria-labelledby="file-heading"
        divider={false}
        emphasis="value"
        valueTrack="fill"
        items={[
          {
            label: 'Campaigns',
            value: (
              <InlineMetadata role="supporting" density="compact">
                <InlineMetadata.Item>2 owned, 1 joined</InlineMetadata.Item>
                <InlineMetadata.Item>
                  <a href="/campaigns" className={standaloneTextActionClasses('accent')}>
                    View campaigns
                  </a>
                </InlineMetadata.Item>
              </InlineMetadata>
            ),
          },
          {
            label: 'Invitations',
            value: (
              <span className="flex flex-col">
                <span>Pending: 1</span>
                <span>Accepted, incomplete: 2</span>
              </span>
            ),
          },
        ]}
      />,
    )

    const list = screen.getByText('Campaigns').closest('dl')
    expect(list).toHaveAttribute('aria-labelledby', 'file-heading')
    expect(list).not.toHaveClass('ui-metadata-list--ruled')
    expect(list).toHaveClass('ui-metadata-list--emphasis-value', 'ui-metadata-list--track-fill')

    const link = screen.getByRole('link', { name: 'View campaigns' })
    const campaignsValue = link.closest('dd')
    expect(campaignsValue?.tagName).toBe('DD')
    expect(campaignsValue).toHaveTextContent('2 owned, 1 joined')
    expect(campaignsValue?.querySelector('[data-inline-metadata-separator]')).toBeInTheDocument()

    const invitations = screen.getByText('Pending: 1').closest('dd')
    expect(invitations).toHaveTextContent('Accepted, incomplete: 2')
    expect(invitations?.parentElement?.tagName).toBe('DL')
  })

  it('keeps row id off the document, including when it matches the label', () => {
    const { container } = render(
      <MetadataList
        items={[
          { id: 'skills', label: 'Skills', value: 'Perception +2' },
          { id: 'Skills', label: 'Skills', value: 'Stealth +4' },
        ]}
      />,
    )

    expect(container.querySelector('[id]')).toBeNull()
    expect(screen.getAllByText('Skills')).toHaveLength(2)
  })

  it('sets a document id only from anchorId', () => {
    render(
      <MetadataList
        items={[
          {
            id: 'row-key',
            anchorId: 'monster-details-skills',
            label: 'Skills',
            value: 'Perception +2',
          },
        ]}
      />,
    )

    expect(document.getElementById('row-key')).toBeNull()
    expect(document.getElementById('monster-details-skills')).toHaveTextContent('Perception +2')
  })

  it('does not publish a document id when two lists reuse the same row id', () => {
    const { container } = render(
      <>
        <MetadataList items={[{ id: 'tools', label: 'Granted tools', value: "Thieves' Tools" }]} />
        <MetadataList items={[{ id: 'tools', label: 'Tool choices', value: 'Choose 1' }]} />
      </>,
    )

    expect(container.querySelectorAll('#tools')).toHaveLength(0)
    expect(container.querySelector('[id]')).toBeNull()
  })
})
