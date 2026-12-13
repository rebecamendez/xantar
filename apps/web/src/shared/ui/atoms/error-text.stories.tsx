import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { ErrorText } from './error-text';

const meta = {
  title: 'Components/Feedback/ErrorText',
  component: ErrorText,
  tags: ['autodocs'],
  args: { children: 'No table is free at that time. Try another one.' },
} satisfies Meta<typeof ErrorText>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('alert')).toHaveTextContent('No table is free at that time.');
  },
};
