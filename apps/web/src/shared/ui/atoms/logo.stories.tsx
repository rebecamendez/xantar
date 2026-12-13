import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { Logo } from './logo';

const meta = {
  title: 'Components/Brand/Logo',
  component: Logo,
  tags: ['autodocs'],
  args: { name: 'Xantar', className: 'text-6xl' },
} satisfies Meta<typeof Logo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('img', { name: 'Xantar' })).toBeVisible();
  },
};

export const Stacked: Story = { args: { variant: 'stacked', className: 'text-4xl' } };

export const Symbol: Story = { args: { variant: 'symbol', className: 'text-7xl' } };

export const Mono: Story = { args: { tone: 'mono', className: 'text-6xl text-primary-strong' } };
