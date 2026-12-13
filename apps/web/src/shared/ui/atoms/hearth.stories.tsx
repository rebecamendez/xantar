import type { Meta, StoryObj } from '@storybook/react-vite';

import { Hearth } from './hearth';

const meta = {
  title: 'Components/Brand/Hearth',
  component: Hearth,
  tags: ['autodocs'],
  args: { className: 'h-96 w-full max-w-xl rounded-control' },
} satisfies Meta<typeof Hearth>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
