import type { Meta, StoryObj } from '@storybook/react-vite';
import { delay, http, HttpResponse } from 'msw';
import { expect, userEvent, within } from 'storybook/test';

import { NO_TABLE, RESERVATION_CONFIRMED, SESSION_EXPIRED } from '../../../../tests/data/reservations.data';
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

export const Waiting: Story = {
  beforeEach: ({ msw }) => {
    msw.use(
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
    msw.use(RESERVATION_CONFIRMED);
  },
  play: async ({ canvasElement }) => {
    await book(canvasElement);
    await expect(await within(canvasElement).findByRole('status')).toHaveTextContent(
      'Booked: table T3 on June 15, 2030 at 21:00',
    );
  },
};

export const NoFreeTable: Story = {
  beforeEach: ({ msw }) => {
    msw.use(NO_TABLE);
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
    msw.use(SESSION_EXPIRED);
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
    msw.use(http.post(CREATE, () => HttpResponse.error()));
  },
  play: async ({ canvasElement }) => {
    await book(canvasElement);
    await expect(await within(canvasElement).findByRole('alert')).toHaveTextContent(
      'Something went wrong. Please try again.',
    );
  },
};
