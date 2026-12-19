import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { CANCELLED_DINNER, UPCOMING_DINNER } from '../../../../tests/data/reservations.data';
import { ReservationCard } from './reservation-card';

const meta = {
  title: 'Features/My reservations/ReservationCard',
  component: ReservationCard,
  args: { reservation: UPCOMING_DINNER, onCancel: fn() },
} satisfies Meta<typeof ReservationCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Active: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Confirmed')).toBeVisible();
    await expect(canvas.getByText('Party of 2 · Dining room · Table T4')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
    await expect(args.onCancel).toHaveBeenCalledWith(UPCOMING_DINNER);
  },
};

export const Cancelling: Story = {
  args: { isCancelling: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: 'Cancel' })).toBeDisabled();
  },
};

export const TooLate: Story = {
  args: { error: 'It is too late to cancel: please call the restaurant.' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('alert')).toHaveTextContent('It is too late to cancel');
  },
};

/** An active reservation whose time has passed: nothing left to cancel. */
export const AlreadyStarted: Story = {
  render: ({ reservation }) => <ReservationCard reservation={reservation} />,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('button', { name: 'Cancel' })).toBeNull();
  },
};

export const Cancelled: Story = {
  args: { reservation: CANCELLED_DINNER },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Cancelled')).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Cancel' })).toBeNull();
  },
};

export const Changeable: Story = {
  args: { onChange: fn() },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Change' }));
    await expect(args.onChange).toHaveBeenCalledWith(UPCOMING_DINNER);
  },
};

export const JustChanged: Story = {
  args: { notice: 'Done: your reservation has changed.' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('status')).toHaveTextContent('Done: your reservation has changed.');
  },
};
