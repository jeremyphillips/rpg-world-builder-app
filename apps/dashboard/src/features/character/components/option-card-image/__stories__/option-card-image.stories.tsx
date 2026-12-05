import type { Meta, StoryObj } from '@storybook/react-vite'

import { OptionCardImage } from '../option-card-image'

const meta = {
  title: 'Dashboard/Character/OptionCardImage',
  component: OptionCardImage,
} satisfies Meta<typeof OptionCardImage>

export default meta

type Story = StoryObj<typeof meta>

export const SystemArt: Story = {
  tags: ['storybook-test-runner-skip'],
  args: {
    display: {
      src: '/app/assets/system/srd-cc-5.2.1/species/primary/elf.jpeg',
      role: 'primary',
      sourceKind: 'system',
    },
    alt: 'Elf',
  },
}
