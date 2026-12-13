import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { TypedTitle } from './typed-title';

const meta = {
  title: 'Components/Brand/TypedTitle',
  component: TypedTitle,
  tags: ['autodocs'],
  args: { lines: ['The pot', 'is already', 'on the fire.'], className: 'text-6xl' },
} satisfies Meta<typeof TypedTitle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('heading', { name: 'The pot is already on the fire.' })).toBeVisible();
  },
};
