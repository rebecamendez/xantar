import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import {
  DAY_RESERVATIONS,
  dayThatMarks,
  MARK_NOT_MARKABLE,
  MARK_TOO_EARLY,
  NO_DAY_RESERVATIONS,
  STAFF_DAY,
  STAFF_NOW,
} from '../../../../tests/data/reservations.data';
import { DayReservations } from './day-reservations';

const meta = {
  title: 'Features/Day reservations/DayReservations',
  component: DayReservations,
  args: { restaurantId: '01900000-0000-7000-8000-000000000001', initialDate: STAFF_DAY, now: STAFF_NOW },
} satisfies Meta<typeof DayReservations>;

export default meta;

/** The first card the day lists with the button: the lunch that started. */
async function firstMarkButton(canvasElement: HTMLElement): Promise<HTMLElement> {
  const [first] = await within(canvasElement).findAllByRole('button', { name: 'Mark as no-show' });
  if (!first) throw new Error('No reservation can be marked.');
  return first;
}
type Story = StoryObj<typeof meta>;

export const TheDay: Story = {
  beforeEach: ({ msw }) => {
    msw.use(DAY_RESERVATIONS);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const day = await canvas.findByRole('region', { name: 'Day reservations' });
    await expect(within(day).getAllByRole('article')).toHaveLength(4);
    await expect(within(day).getByText('Xoán Pérez')).toBeVisible();
  },
};

export const Empty: Story = {
  beforeEach: ({ msw }) => {
    msw.use(NO_DAY_RESERVATIONS);
  },
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByText('There are no reservations on this day.')).toBeVisible();
  },
};

export const MarkNoShow: Story = {
  beforeEach: ({ msw }) => {
    msw.use(...dayThatMarks());
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await firstMarkButton(canvasElement));
    await userEvent.click(canvas.getByRole('button', { name: 'Yes, mark as no-show' }));
    await waitFor(() => expect(canvas.getByText('No-show')).toBeVisible());
    await expect(canvas.getByRole('button', { name: 'Mark as no-show' })).toBeDisabled();
  },
};

export const TooEarlyForTheServer: Story = {
  beforeEach: ({ msw }) => {
    msw.use(DAY_RESERVATIONS, MARK_TOO_EARLY);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await firstMarkButton(canvasElement));
    await userEvent.click(canvas.getByRole('button', { name: 'Yes, mark as no-show' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent('It is too early');
  },
};

export const NotMarkable: Story = {
  beforeEach: ({ msw }) => {
    msw.use(DAY_RESERVATIONS, MARK_NOT_MARKABLE);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await firstMarkButton(canvasElement));
    await userEvent.click(canvas.getByRole('button', { name: 'Yes, mark as no-show' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent('cannot be marked as a no-show');
  },
};
