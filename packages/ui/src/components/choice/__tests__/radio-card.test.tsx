import { Icon } from '../../ui/icon/icon'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import { RadioCard } from '../radio-card.client'

const options = [
  {
    label: 'Modern 5e',
    value: '5e',
    description: 'A familiar modern fantasy rules framework.',
    summaryItems: ['Ascending AC', 'Proficiency bonus'],
  },
  {
    label: 'Modern 3e',
    value: '3e',
    description: 'A detailed d20 framework with ascending armor class.',
    summaryItems: ['Ascending AC', 'Attack bonuses'],
  },
]

describe('RadioCard', () => {
  it('uses quiet tone chrome when tone is quiet', () => {
    render(
      <RadioCard
        aria-label="Connection kind"
        density="compact"
        tone="quiet"
        options={[{ label: 'Owner', value: 'owns', description: 'Controls the location' }]}
      />,
    )

    const shell = screen.getByRole('radio', { name: /Owner/i }).closest('.ui-card')
    expect(shell).toHaveClass('ui-card--quiet')
    expect(shell).not.toHaveClass('ui-card--strong')
  })

  it('uses subtle tone chrome and title-line control alignment by default', () => {
    render(
      <RadioCard
        aria-label="Edition preset"
        options={[{ label: 'Modern 5e', value: '5e', description: 'Familiar modern fantasy.' }]}
      />,
    )

    const radio = screen.getByRole('radio', { name: /Modern 5e/i })
    const shell = radio.closest('.ui-card')
    expect(shell).toHaveClass('ui-card--subtle', 'ui-card--interactive')
    expect(shell).not.toHaveClass('ui-card--selected', 'ui-card--strong')

    const titleLineAlign = radio.closest('.ui-radio-card__leading-title-line')
    expect(titleLineAlign).toHaveClass('ui-radio-card__leading-title-line--comfortable')
  })

  it('matches title-end action height for compact cards with onDetails', () => {
    render(
      <RadioCard
        aria-label="Class"
        density="compact"
        options={[
          {
            label: 'Fighter',
            value: 'fighter',
            description: 'A martial class.',
            onDetails: () => {},
          },
        ]}
      />,
    )

    const radio = screen.getByRole('radio', { name: /Fighter/i })
    const titleLineAlign = radio.closest('.ui-radio-card__leading-title-line')
    expect(titleLineAlign).toHaveClass('ui-radio-card__leading-title-line--title-end')
    expect(titleLineAlign).not.toHaveClass('ui-radio-card__leading-title-line--compact')
  })

  it('applies density body padding inside the radio card shell', () => {
    render(
      <RadioCard
        aria-label="Connection kind"
        density="compact"
        options={[{ label: 'Owner', value: 'owns' }]}
      />,
    )

    const shell = screen.getByRole('radio', { name: /Owner/i }).closest('.ui-card')
    const body = shell?.querySelector('.ui-radio-card__body')
    expect(shell).toHaveClass('ui-card--compact')
    expect(body).toHaveClass('ui-radio-card__body')
    expect(body).not.toHaveClass('pl-3', 'px-4', 'py-2')
  })

  it('selects an option on click', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <RadioCard aria-label="Edition preset" options={options} onValueChange={onValueChange} />,
    )
    await user.click(screen.getByRole('radio', { name: /Modern 3e/i }))
    expect(onValueChange).toHaveBeenCalledWith('3e')
  })

  it('calls onValueChange when the selected option is clicked again', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <RadioCard
        aria-label="Edition preset"
        options={options}
        value="5e"
        onValueChange={onValueChange}
      />,
    )

    await user.click(screen.getByRole('radio', { name: /Modern 5e/i }))

    expect(onValueChange).toHaveBeenCalledWith('5e')
    expect(onValueChange).toHaveBeenCalledTimes(1)
  })

  it('marks the selected option as checked', () => {
    render(<RadioCard aria-label="Edition preset" options={options} value="5e" />)
    expect(screen.getByRole('radio', { name: /Modern 5e/i })).toBeChecked()
  })

  it('renders compact summary items as an inline line', () => {
    render(
      <RadioCard
        aria-label="Species"
        density="compact"
        options={[
          {
            label: 'Dwarf',
            value: 'dwarf',
            description: 'Humanoid',
            summaryItems: ['Darkvision', 'Dwarven Resilience'],
          },
        ]}
      />,
    )
    expect(screen.getByText('Darkvision · Dwarven Resilience')).toBeInTheDocument()
  })

  it('renders titleMeta inline after the title', () => {
    render(
      <RadioCard
        aria-label="Species"
        density="compact"
        options={[
          {
            label: 'Elf',
            value: 'elf',
            description: 'Humanoid',
            titleMeta: 'Heritage required',
          },
        ]}
      />,
    )

    expect(screen.getByRole('radio', { name: /Elf/i })).toBeInTheDocument()
    expect(screen.getByText('Elf')).toBeInTheDocument()
    expect(screen.getByText('Heritage required')).toBeInTheDocument()
  })

  it('renders stacked summary lines for dependent-choice cards', () => {
    render(
      <RadioCard
        aria-label="Elven Lineage"
        density="compact"
        options={[
          {
            label: 'Drow',
            value: 'drow',
            summaryLines: [
              'L1: Darkvision 120 ft · Dancing Lights cantrip',
              'L3: Faerie Fire spell',
            ],
          },
        ]}
      />,
    )

    expect(screen.getByText('L1: Darkvision 120 ft · Dancing Lights cantrip')).toBeInTheDocument()
    expect(screen.getByText('L3: Faerie Fire spell')).toBeInTheDocument()
  })

  it('renders rich summary content under the description', () => {
    render(
      <RadioCard
        aria-label="Starting equipment options"
        options={[
          {
            label: 'Starting Gold',
            value: 'starting-gold',
            description: 'Take 75 GP instead of standard equipment.',
            summaryContent: <span>75 GP base</span>,
          },
        ]}
      />,
    )

    expect(screen.getByText('75 GP base')).toBeInTheDocument()
  })

  it('renders an inline title badge when provided', () => {
    render(
      <RadioCard
        aria-label="Edition preset"
        options={[{ label: 'Modern 5e', value: '5e', badge: 'Recommended' }]}
      />,
    )
    expect(screen.getByText('Recommended')).toBeInTheDocument()
  })

  it('renders embedded content inside a shell without a details action', () => {
    render(
      <RadioCard
        aria-label="Species"
        value="elf"
        options={[
          {
            label: 'Elf',
            value: 'elf',
            description: 'Humanoid',
            embeddedContent: <p>Lineage picker</p>,
          },
        ]}
      />,
    )

    const shell = screen.getByRole('radio', { name: /Elf/i }).closest('.ui-card--selected')
    expect(shell).toHaveClass('ui-card--subtle')
    expect(shell).toHaveTextContent('Lineage picker')
  })

  it('renders footer content inside the shell when the option is not selected', () => {
    render(
      <RadioCard
        aria-label="Species"
        value=""
        options={[
          {
            label: 'Dwarf',
            value: 'dwarf',
            footerContent: <p>Requires strength 13</p>,
          },
        ]}
      />,
    )

    expect(screen.getByText('Requires strength 13')).toBeInTheDocument()
    const shell = screen.getByRole('radio', { name: /Dwarf/i }).closest('.ui-card')
    expect(shell).toHaveClass('ui-card--subtle')
  })

  it('renders embedded content inside the selected card shell', () => {
    render(
      <RadioCard
        aria-label="Species"
        density="compact"
        value="elf"
        options={[
          {
            label: 'Elf',
            value: 'elf',
            description: 'Humanoid',
            titleMeta: 'Heritage required',
            onDetails: vi.fn(),
            embeddedContent: <p>Gnomish Lineage picker</p>,
          },
        ]}
      />,
    )

    const elfCard = screen.getByRole('radio', { name: /Elf/i }).closest('.ui-radio-card')
    expect(elfCard).toHaveTextContent('Gnomish Lineage picker')
  })

  it('hides embedded content when the option is not selected', () => {
    render(
      <RadioCard
        aria-label="Species"
        density="compact"
        value=""
        options={[
          {
            label: 'Elf',
            value: 'elf',
            description: 'Humanoid',
            onDetails: vi.fn(),
            embeddedContent: <p>Gnomish Lineage picker</p>,
          },
        ]}
      />,
    )

    expect(screen.queryByText('Gnomish Lineage picker')).not.toBeInTheDocument()
  })

  it('renders row variant without card shadow and with subtle selected fill', () => {
    render(
      <RadioCard
        aria-label="Elven Lineage"
        variant="row"
        density="compact"
        value="drow"
        options={[
          {
            label: 'Drow',
            value: 'drow',
            summaryLines: ['L1: Darkvision 120 ft · Dancing Lights cantrip'],
          },
          {
            label: 'High Elf',
            value: 'high-elf',
            summaryLines: ['L1: Prestidigitation cantrip'],
          },
        ]}
      />,
    )

    const drowRow = screen.getByRole('radio', { name: /Drow/i }).closest('.ui-radio-card--row')
    expect(drowRow).toBeTruthy()
    expect(drowRow).toHaveClass(
      'ui-interactive-row--selected-bordered',
      'ui-radio-card--row-compact',
    )
    expect(drowRow).not.toHaveClass('ui-card--selected', 'ui-card--compact')
  })

  it('renders embedded panel slot edge-to-edge inside the card shell', () => {
    render(
      <RadioCard
        aria-label="Species"
        density="compact"
        value="elf"
        options={[
          {
            label: 'Elf',
            value: 'elf',
            description: 'Humanoid',
            onDetails: vi.fn(),
            embeddedSlotTone: 'panel',
            embeddedContent: <p>Configuration panel</p>,
          },
        ]}
      />,
    )

    const panel = screen.getByText('Configuration panel').parentElement
    expect(panel).toHaveTextContent('Configuration panel')
    expect(panel).toHaveClass('ui-option-card__embedded--panel')
    expect(panel).not.toHaveClass('ui-option-card__embedded--in-flow')
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(<RadioCard aria-label="Edition preset" options={options} />)
    await expectNoAxeViolations(container)
  })

  it('renders leading icons instead of radio circles when visualControl is icon', () => {
    const { container } = render(
      <RadioCard
        aria-label="Table type"
        visualControl="icon"
        density="compact"
        value="levelProgression"
        options={[
          {
            label: 'Level progression',
            value: 'levelProgression',
            description: 'Values by character level',
            icon: <Icon name="chart-no-axes-column" size="2xl" />,
          },
          {
            label: 'General table',
            value: 'general',
            description: 'Custom rows and columns',
            icon: <Icon name="grid-3x3" size="2xl" />,
          },
        ]}
      />,
    )

    expect(container.querySelector('[data-icon="chart-no-axes-column"]')).toBeInTheDocument()
    expect(container.querySelector('[data-icon="grid-3x3"]')).toBeInTheDocument()
    expect(container.querySelector('[class*="rounded-full"]')).toBeNull()
  })

  it('selects an icon-control option on click and via keyboard', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <RadioCard
        aria-label="Table type"
        visualControl="icon"
        density="compact"
        options={[
          {
            label: 'Level progression',
            value: 'levelProgression',
            icon: <Icon name="chart-no-axes-column" size="2xl" />,
          },
          {
            label: 'General table',
            value: 'general',
            icon: <Icon name="grid-3x3" size="2xl" />,
          },
        ]}
        onValueChange={onValueChange}
      />,
    )

    await user.click(screen.getByRole('radio', { name: /General table/i }))
    expect(onValueChange).toHaveBeenCalledWith('general')

    const general = screen.getByRole('radio', { name: /General table/i })
    general.focus()
    await user.keyboard('{Space}')
    expect(onValueChange).toHaveBeenLastCalledWith('general')
  })

  it('applies selected card styling in icon mode', () => {
    render(
      <RadioCard
        aria-label="Table type"
        visualControl="icon"
        density="compact"
        value="general"
        options={[
          {
            label: 'Level progression',
            value: 'levelProgression',
            icon: <Icon name="chart-no-axes-column" size="2xl" />,
          },
          {
            label: 'General table',
            value: 'general',
            icon: <Icon name="grid-3x3" size="2xl" />,
          },
        ]}
      />,
    )

    const selected = screen.getByRole('radio', { name: /General table/i })
    expect(selected).toBeChecked()
    expect(selected.closest('.ui-card--selected')).toBeTruthy()
  })

  it('opens details without selecting the card', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    const onDetails = vi.fn()
    render(
      <RadioCard
        aria-label="Species"
        density="compact"
        value=""
        options={[
          {
            label: 'Dwarf',
            value: 'dwarf',
            description: 'Humanoid',
            onDetails,
          },
        ]}
        onValueChange={onValueChange}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'View Dwarf details' }))
    expect(onDetails).toHaveBeenCalledTimes(1)
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('renders the details action inline with the title row', () => {
    render(
      <RadioCard
        aria-label="Species"
        density="compact"
        options={[
          {
            label: 'Dwarf',
            value: 'dwarf',
            description: 'Humanoid',
            onDetails: vi.fn(),
          },
        ]}
      />,
    )

    const title = screen.getByText('Dwarf')
    const titleRow = title.closest('.ui-option-card__title-line')
    const detailsButton = screen.getByRole('button', { name: 'View Dwarf details' })

    expect(titleRow).toContainElement(title)
    expect(titleRow).toContainElement(detailsButton)
  })

  it('renders an info icon on the details action', () => {
    const { container } = render(
      <RadioCard
        aria-label="Classes"
        density="compact"
        options={[
          {
            label: 'Fighter',
            value: 'fighter',
            onDetails: vi.fn(),
          },
        ]}
      />,
    )

    const detailsButton = screen.getByRole('button', { name: 'View Fighter details' })
    expect(detailsButton).toHaveClass('ui-button--text', 'ui-button--icon-xs')
    expect(detailsButton).toHaveAttribute('type', 'button')

    const icon = container.querySelector('[data-icon="info"]')
    expect(icon).toBeInTheDocument()
    expect(icon).toHaveClass('ui-icon--owner')
    expect(icon).not.toHaveClass('ui-icon--2xl')
  })

  it('renders a media slot above the card body', () => {
    render(
      <RadioCard
        aria-label="Classes"
        options={[
          {
            label: 'Fighter',
            value: 'fighter',
            media: <img src="/fighter.jpeg" alt="" data-testid="class-art" />,
            onDetails: vi.fn(),
          },
        ]}
      />,
    )

    expect(screen.getByTestId('class-art')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /Fighter/i })).toBeInTheDocument()
  })

  it('selects the card when the media slot is clicked', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()

    render(
      <RadioCard
        aria-label="Classes"
        onValueChange={onValueChange}
        options={[
          {
            label: 'Fighter',
            value: 'fighter',
            media: <img src="/fighter.jpeg" alt="" data-testid="class-art" />,
            onDetails: vi.fn(),
          },
        ]}
      />,
    )

    await user.click(screen.getByTestId('class-art'))
    expect(onValueChange).toHaveBeenCalledWith('fighter')
  })

  it('reveals a summary badge tooltip on keyboard focus', async () => {
    const user = userEvent.setup()
    render(
      <RadioCard
        aria-label="Classes"
        options={[
          {
            label: 'Wizard',
            value: 'wizard',
            summaryBadge: {
              label: 'Full caster',
              tooltip: 'Eventually reaches 9th-level spell slots.',
            },
            onDetails: vi.fn(),
          },
        ]}
      />,
    )

    await user.hover(screen.getByText('Full caster'))

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Eventually reaches 9th-level spell slots.',
    )
  })

  it('uses a three-column container grid when columns is three', () => {
    const { container } = render(
      <RadioCard
        aria-label="Classes"
        columns="three"
        options={[
          { label: 'Fighter', value: 'fighter' },
          { label: 'Wizard', value: 'wizard' },
        ]}
      />,
    )

    expect(container.firstElementChild).toHaveClass('@3xl:grid-cols-3')
  })
})
