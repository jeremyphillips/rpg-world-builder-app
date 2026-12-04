import { monsterAttackActionPartsToProse } from '@rpg/contracts'
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { StatBlockProseView } from './presentation/stat-block-prose'

describe('StatBlockProseView', () => {
  it('renders lead segments with stat-block-lead', () => {
    const prose = monsterAttackActionPartsToProse({
      attackLabel: 'Melee Attack Roll',
      bonusAndDistance: '+5, reach 5 ft.',
      hitBody: '7 (1d8 + 3) Piercing damage',
    })
    const { container } = render(<StatBlockProseView prose={prose} />)
    const leads = container.querySelectorAll('.stat-block-lead--inline')
    expect(leads).toHaveLength(2)
    expect(leads[0]?.textContent).toBe('Melee Attack Roll:')
    expect(leads[1]?.textContent).toBe('Hit:')
    expect(container.textContent).toContain('Melee Attack Roll:')
    expect(container.textContent).toContain('Hit:')
  })

  it('keeps inline attack leads on one paragraph inside flex column parents', () => {
    const prose = monsterAttackActionPartsToProse({
      attackLabel: 'Melee or Ranged Attack Roll',
      bonusAndDistance: '+4, reach 5 ft. or range 20/60 ft.',
      hitBody: '4 (1d4 + 2) Piercing damage',
    })
    const { container } = render(
      <div className="flex flex-col gap-1">
        <StatBlockProseView prose={prose} />
      </div>,
    )
    const paragraphs = container.querySelectorAll('p.text-style-body-compact')
    expect(paragraphs).toHaveLength(1)
    expect(paragraphs[0]?.textContent).toBe(
      'Melee or Ranged Attack Roll: +4, reach 5 ft. or range 20/60 ft. Hit: 4 (1d4 + 2) Piercing damage.',
    )
  })

  it('renders a space after paragraph leads before body text', () => {
    const { container } = render(
      <StatBlockProseView
        document={[
          [
            { kind: 'lead', treatment: 'paragraph', label: 'Spellbook' },
            { kind: 'text', value: 'Your spellbook contains the level 1+ spells you know.' },
          ],
        ]}
      />,
    )
    expect(container.textContent).toBe(
      'Spellbook: Your spellbook contains the level 1+ spells you know.',
    )
  })
})
