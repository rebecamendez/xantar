import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { LoadMore } from './load-more';

const meta = {
  title: 'Components/Lists/LoadMore',
  component: LoadMore,
  tags: ['autodocs'],
  args: {
    onLoadMore: fn(),
    isLoading: false,
    labels: { more: 'Show more', loading: 'Loading more…', retry: 'Try again' },
  },
} satisfies Meta<typeof LoadMore>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Show more' }));
    await expect(args.onLoadMore).toHaveBeenCalled();
  },
};

export const Loading: Story = {
  args: { isLoading: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('status')).toHaveTextContent('Loading more…');
    await expect(canvas.getByRole('button', { name: 'Loading more…' })).toBeDisabled();
  },
};

export const Failed: Story = {
  args: { error: 'We could not load more. Check your connection and try again.' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('alert')).toHaveTextContent('We could not load more');
    await expect(canvas.getByRole('button', { name: 'Try again' })).toBeEnabled();
  },
};
