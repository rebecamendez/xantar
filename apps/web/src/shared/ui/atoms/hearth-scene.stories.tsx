import type { Meta, StoryObj } from '@storybook/react-vite';

import { HearthScene } from './hearth-scene';

const meta = {
  title: 'Components/Brand/HearthScene',
  component: HearthScene,
  tags: ['autodocs'],
  args: { className: 'h-96 w-full max-w-xl rounded-control' },
} satisfies Meta<typeof HearthScene>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
