import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import {
  CANCELLED_BRUNCH,
  LATER_DINNER,
  NO_SHOW_BREAKFAST,
  STAFF_DAY,
  STAFF_NOW,
  STARTED_LUNCH,
} from '../../../../tests/data/reservations.data';
import { DayReservationCard } from './day-reservation-card';

const meta = {
  title: 'Features/Day reservations/DayReservationCard',
  component: DayReservationCard,
  args: { date: STAFF_DAY, reservation: STARTED_LUNCH, noShowThreshold: 3, now: STAFF_NOW, onMark: fn() },
} satisfies Meta<typeof DayReservationCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Started: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Ana García')).toBeVisible();
    await expect(canvas.getByText('Party of 2 · Terrace · Table T4 · +34600000101')).toBeVisible();
    await expect(canvas.getByText('Started 25 min ago.')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Mark as no-show' })).toBeEnabled();
  },
};

export const AsksBeforeMarking: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Mark as no-show' }));
    await expect(canvas.getByText('Mark this reservation as a no-show?')).toBeVisible();
    await expect(canvas.getByText(/goes from 1 to 2 no-shows. At 3 they cannot book/)).toBeVisible();
    await expect(args.onMark).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'Yes, mark as no-show' }));
    await expect(args.onMark).toHaveBeenCalledWith(STARTED_LUNCH);
  },
};

export const LeftAsItIs: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Mark as no-show' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Leave it as it is' }));
    await expect(args.onMark).not.toHaveBeenCalled();
    await expect(canvas.getByRole('button', { name: 'Mark as no-show' })).toBeVisible();
  },
};

export const NotStartedYet: Story = {
  args: { reservation: LATER_DINNER },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Mark as no-show' })).toBeDisabled();
    await expect(canvas.getByText('It can be marked once the reservation starts.')).toBeVisible();
  },
};

export const Marking: Story = {
  args: { isMarking: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: 'Mark as no-show' })).toBeDisabled();
  },
};

export const TooEarly: Story = {
  args: { error: 'It is too early: the reservation has not started yet.' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('alert')).toHaveTextContent('It is too early');
  },
};

export const Cancelled: Story = {
  args: { reservation: CANCELLED_BRUNCH },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Cancelled')).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Mark as no-show' })).toBeNull();
    await expect(canvas.getByText('A cancelled reservation cannot be marked.')).toBeVisible();
  },
};

export const AlreadyNoShow: Story = {
  args: { reservation: NO_SHOW_BREAKFAST },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('No-show')).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Mark as no-show' })).toBeNull();
    await expect(canvas.getByText('It already counts against the customer.')).toBeVisible();
  },
};
