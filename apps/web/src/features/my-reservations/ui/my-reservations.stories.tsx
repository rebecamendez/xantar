import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import {
  CANCEL_NOT_CANCELLABLE,
  CANCEL_TOO_LATE,
  LIST_SESSION_EXPIRED,
  MANY_RESERVATIONS,
  MY_RESERVATIONS,
  NO_RESERVATIONS,
  reservationsThatCancel,
  reservationsThatChange,
  SECOND_PAGE_FAILS_ONCE,
} from '../../../../tests/data/reservations.data';
import { MyReservations } from './my-reservations';

const meta = {
  title: 'Features/My reservations/MyReservations',
  component: MyReservations,
} satisfies Meta<typeof MyReservations>;

export default meta;
type Story = StoryObj<typeof meta>;

export const UpcomingFirst: Story = {
  beforeEach: ({ msw }) => {
    msw.use(MY_RESERVATIONS);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const upcoming = await canvas.findByRole('region', { name: 'Upcoming' });
    await expect(within(upcoming).getByText('Confirmed')).toBeVisible();
    await expect(canvas.queryByRole('region', { name: 'Past' })).toBeNull();
  },
};

export const PastOnRequest: Story = {
  beforeEach: ({ msw }) => {
    msw.use(MY_RESERVATIONS);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Show past reservations' }));
    await expect(within(await canvas.findByRole('region', { name: 'Past' })).getByText('Cancelled')).toBeVisible();
    await expect(canvas.getByText('That is all: you have no more reservations.')).toBeVisible();
  },
};

export const LoadsMoreAsYouScroll: Story = {
  beforeEach: ({ msw }) => {
    msw.use(MANY_RESERVATIONS);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const upcoming = await canvas.findByRole('region', { name: 'Upcoming' });
    await waitFor(() => expect(within(upcoming).getAllByRole('article')).toHaveLength(4));
    await expect(canvas.getByText('2 more reservations loaded')).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Show more' })).toBeNull();
  },
};

export const MorePastOnes: Story = {
  beforeEach: ({ msw }) => {
    msw.use(MANY_RESERVATIONS);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Show past reservations' }));
    const past = await canvas.findByRole('region', { name: 'Past' });
    await waitFor(async () => {
      const more = within(past).queryByRole('button', { name: 'Show more' });
      if (more) await userEvent.click(more);
      await expect(within(past).getAllByRole('article')).toHaveLength(3);
    });
  },
};

export const APageFailsAndIsRetried: Story = {
  beforeEach: ({ msw }) => {
    msw.use(SECOND_PAGE_FAILS_ONCE);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const upcoming = await canvas.findByRole('region', { name: 'Upcoming' });
    await expect(await canvas.findByRole('alert')).toHaveTextContent('We could not load more reservations');
    await expect(within(upcoming).getAllByRole('article')).toHaveLength(2);
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(within(upcoming).getAllByRole('article')).toHaveLength(4));
    await expect(canvas.queryByRole('alert')).toBeNull();
  },
};

export const Empty: Story = {
  beforeEach: ({ msw }) => {
    msw.use(NO_RESERVATIONS);
  },
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByText('You have no upcoming reservations.')).toBeVisible();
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
    const upcoming = await canvas.findByRole('region', { name: 'Upcoming' });
    await waitFor(() => expect(within(upcoming).getByText('Cancelled')).toBeVisible());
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

export const ChangesTheReservation: Story = {
  beforeEach: ({ msw }) => {
    msw.use(...reservationsThatChange());
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Change' }));
    await userEvent.click(await canvas.findByRole('button', { name: '21:30' }));
    await userEvent.click(canvas.getByRole('combobox', { name: 'Party size' }));
    await userEvent.click(await within(document.body).findByRole('option', { name: '4' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Save changes' })).toBeEnabled());
    await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
    await expect(await canvas.findByText('Done: your reservation has changed.')).toBeVisible();
    await expect(canvas.getByText('Party of 4 · Dining room · Table T6')).toBeVisible();
  },
};
