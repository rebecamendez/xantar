import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import {
  CHANGE_FAILS,
  CHANGE_OPTIONS,
  CHANGE_SAVES,
  CHANGE_TOO_LATE,
  UPCOMING_DINNER,
} from '../../../../tests/data/reservations.data';
import { ChangeReservationPanel } from './change-reservation-panel';

const meta = {
  title: 'Features/My reservations/ChangeReservationPanel',
  component: ChangeReservationPanel,
  args: { reservation: UPCOMING_DINNER, onChanged: fn(), onClose: fn() },
  beforeEach: ({ msw }) => {
    msw.use(CHANGE_OPTIONS);
  },
} satisfies Meta<typeof ChangeReservationPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unchanged: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText('If there is no table for the change, your reservation stays as it was.'),
    ).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    await waitFor(() => expect(canvas.getByRole('button', { name: '21:15' })).toBeDisabled());
  },
};

export const NoTable: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('combobox', { name: 'Party size' }));
    await userEvent.click(await within(document.body).findByRole('option', { name: '4' }));
    await expect(await canvas.findByText('No table for a party of 4 at 21:00.')).toBeVisible();
    await expect(canvas.getByText(/Your reservation stays as it was/)).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  },
};

export const Saves: Story = {
  beforeEach: ({ msw }) => {
    msw.use(CHANGE_OPTIONS, CHANGE_SAVES);
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: '21:30' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Save changes' })).toBeEnabled());
    await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(args.onChanged).toHaveBeenCalled());
  },
};

export const SaveFails: Story = {
  beforeEach: ({ msw }) => {
    msw.use(CHANGE_OPTIONS, CHANGE_FAILS);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: '21:30' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Save changes' })).toBeEnabled());
    await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
    const alert = await canvas.findByRole('alert');
    await expect(alert).toHaveTextContent('We could not save the change.');
    await expect(alert).toHaveTextContent('Your reservation stays as it was');
    await expect(canvas.getByRole('button', { name: 'Try again' })).toBeEnabled();
  },
};

export const TooLate: Story = {
  beforeEach: ({ msw }) => {
    msw.use(CHANGE_OPTIONS, CHANGE_TOO_LATE);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: '21:30' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Save changes' })).toBeEnabled());
    await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent('It is too late to change it');
  },
};

export const LeftAsItIs: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Leave it as it is' }));
    await expect(args.onClose).toHaveBeenCalled();
  },
};
