import type { Meta, StoryObj } from '@storybook/react-vite';
import { delay, http, HttpResponse } from 'msw';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import {
  NO_TABLE,
  RESERVATION_CONFIRMED,
  RESTAURANT_CLOSED,
  SESSION_EXPIRED,
  TABLE_FREE,
} from '../../../../tests/data/reservations.data';
import { BookTableForm } from './book-table-form';

const meta = {
  title: 'Features/Book a table/BookTableForm',
  component: BookTableForm,
  args: { restaurantId: '01900000-0000-7000-8000-000000000001', customerId: '01900000-0000-7000-8000-000000000101' },
} satisfies Meta<typeof BookTableForm>;

export default meta;
type Story = StoryObj<typeof meta>;

const CREATE = '*/restaurants/:restaurantId/reservations';

/** Fills the date, the one field the form starts without, and sends it. */
async function book(canvasElement: HTMLElement): Promise<void> {
  const canvas = within(canvasElement);
  await userEvent.type(canvas.getByLabelText('Date'), '2030-06-15');
  await userEvent.click(canvas.getByRole('button', { name: 'Book' }));
}

export const Empty: Story = {};

export const WithoutDate: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Book' }));
    const date = canvas.getByLabelText('Date');
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Check this field');
    await expect(date).toHaveAttribute('aria-invalid', 'true');
    await expect(date).toHaveAccessibleDescription('Check this field');
  },
};

/** Fills the date only: the form asks by itself, with the time and the party size it starts with. */
async function pickDate(canvasElement: HTMLElement): Promise<void> {
  await userEvent.type(within(canvasElement).getByLabelText('Date'), '2030-06-15');
}

export const TableFree: Story = {
  beforeEach: ({ msw }) => {
    msw.use(TABLE_FREE);
  },
  play: async ({ canvasElement }) => {
    await pickDate(canvasElement);
    await expect(await within(canvasElement).findByRole('status')).toHaveTextContent('There is a table free');
    await expect(within(canvasElement).getByRole('button', { name: 'Book' })).toBeEnabled();
  },
};

export const RestaurantClosed: Story = {
  beforeEach: ({ msw }) => {
    msw.use(RESTAURANT_CLOSED);
  },
  play: async ({ canvasElement }) => {
    await pickDate(canvasElement);
    await expect(await within(canvasElement).findByRole('status')).toHaveTextContent(
      'The restaurant is closed at that time.',
    );
    await expect(within(canvasElement).getByRole('button', { name: 'Book' })).toBeDisabled();
  },
};

export const Waiting: Story = {
  beforeEach: ({ msw }) => {
    msw.use(
      TABLE_FREE,
      http.post(CREATE, async () => {
        await delay('infinite');
        return HttpResponse.json({});
      }),
    );
  },
  play: async ({ canvasElement }) => {
    await book(canvasElement);
    await expect(await within(canvasElement).findByRole('button', { name: 'Book' })).toBeDisabled();
  },
};

export const Booked: Story = {
  beforeEach: ({ msw }) => {
    msw.use(TABLE_FREE, RESERVATION_CONFIRMED);
  },
  play: async ({ canvasElement }) => {
    await book(canvasElement);
    await waitFor(() =>
      expect(within(canvasElement).getByRole('status')).toHaveTextContent('Booked: table T3 on June 15, 2030 at 21:00'),
    );
  },
};

export const NoFreeTable: Story = {
  beforeEach: ({ msw }) => {
    msw.use(TABLE_FREE, NO_TABLE);
  },
  play: async ({ canvasElement }) => {
    await book(canvasElement);
    await expect(await within(canvasElement).findByRole('alert')).toHaveTextContent(
      'No table is free at that time. Try another one.',
    );
  },
};

export const SessionNotValid: Story = {
  beforeEach: ({ msw }) => {
    msw.use(TABLE_FREE, SESSION_EXPIRED);
  },
  play: async ({ canvasElement }) => {
    await book(canvasElement);
    await expect(await within(canvasElement).findByRole('alert')).toHaveTextContent(
      'Your session is not valid. Please sign in again.',
    );
  },
};

export const ApiUnreachable: Story = {
  beforeEach: ({ msw }) => {
    msw.use(
      TABLE_FREE,
      http.post(CREATE, () => HttpResponse.error()),
    );
  },
  play: async ({ canvasElement }) => {
    await book(canvasElement);
    await expect(await within(canvasElement).findByRole('alert')).toHaveTextContent(
      'Something went wrong. Please try again.',
    );
  },
};
