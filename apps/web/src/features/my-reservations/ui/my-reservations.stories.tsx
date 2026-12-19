import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import {
  CANCEL_NOT_CANCELLABLE,
  CANCEL_TOO_LATE,
  LIST_SESSION_EXPIRED,
  MY_RESERVATIONS,
  NO_RESERVATIONS,
  reservationsThatCancel,
} from '../../../../tests/data/reservations.data';
import { MyReservations } from './my-reservations';

const meta = {
  title: 'Features/My reservations/MyReservations',
  component: MyReservations,
} satisfies Meta<typeof MyReservations>;

export default meta;
type Story = StoryObj<typeof meta>;

export const UpcomingAndPast: Story = {
  beforeEach: ({ msw }) => {
    msw.use(MY_RESERVATIONS);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const upcoming = await canvas.findByRole('region', { name: 'Upcoming' });
    await expect(within(upcoming).getByText('Confirmed')).toBeVisible();
    await expect(within(canvas.getByRole('region', { name: 'Past' })).getByText('Cancelled')).toBeVisible();
  },
};

export const Empty: Story = {
  beforeEach: ({ msw }) => {
    msw.use(NO_RESERVATIONS);
  },
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByText('You have no reservations yet.')).toBeVisible();
  },
};

export const SessionExpired: Story = {
  beforeEach: ({ msw }) => {
    msw.use(LIST_SESSION_EXPIRED);
  },
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByRole('alert')).toHaveTextContent('Your session is not valid');
  },
};

export const Cancel: Story = {
  beforeEach: ({ msw }) => {
    msw.use(...reservationsThatCancel());
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Cancel' }));
    const past = await canvas.findByRole('region', { name: 'Past' });
    await waitFor(() => expect(within(past).getAllByText('Cancelled')).toHaveLength(2));
    await expect(canvas.queryByRole('button', { name: 'Cancel' })).toBeNull();
  },
};

export const TooLateToCancel: Story = {
  beforeEach: ({ msw }) => {
    msw.use(MY_RESERVATIONS, CANCEL_TOO_LATE);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Cancel' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent('It is too late to cancel');
    await expect(canvas.getByRole('button', { name: 'Cancel' })).toBeEnabled();
  },
};

export const NotCancellable: Story = {
  beforeEach: ({ msw }) => {
    msw.use(MY_RESERVATIONS, CANCEL_NOT_CANCELLABLE);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Cancel' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent('That reservation cannot be cancelled.');
  },
};
