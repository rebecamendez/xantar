import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import {
  RESTAURANT_SETUP,
  RESTAURANT_WITHOUT_SHIFTS,
  SETUP_RESTAURANT_ID,
  SHIFT_ADDED,
  SHIFT_OVERLAPS,
  SHIFT_REMOVED,
  TABLE_ADDED,
  TABLE_CODE_TAKEN,
  TABLE_HAS_RESERVATIONS,
  TABLE_REMOVED,
} from '../../../../tests/data/restaurant-setup.data';
import { RestaurantSetup } from './restaurant-setup';

const meta = {
  title: 'Features/Restaurant setup/RestaurantSetup',
  component: RestaurantSetup,
  args: { restaurantId: SETUP_RESTAURANT_ID },
} satisfies Meta<typeof RestaurantSetup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WeekAndTables: Story = {
  beforeEach: ({ msw }) => {
    msw.use(RESTAURANT_SETUP);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Casa Xantar')).toBeVisible();
    await expect(canvas.getByText('Local times: Europe/Madrid')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Remove the 13:00 – 16:00 shift on Tuesday' })).toBeVisible();
    await expect(within(canvas.getByRole('region', { name: 'Terrace' })).getByText('T4')).toBeVisible();
    await expect(canvas.getAllByText('2 people').length).toBeGreaterThan(0);
    await expect(canvas.getByText('1 person')).toBeVisible();
    await expect(canvas.getByText('4 tables. The largest seats 4: a bigger party cannot book.')).toBeVisible();
  },
};

export const NoShifts: Story = {
  beforeEach: ({ msw }) => {
    msw.use(RESTAURANT_WITHOUT_SHIFTS);
  },
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByText('There are no shifts yet')).toBeVisible();
  },
};

export const InvalidHours: Story = {
  beforeEach: ({ msw }) => {
    msw.use(RESTAURANT_SETUP);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Add shift on Monday' }));
    const form = canvas.getByRole('form', { name: 'New shift on Monday' });
    await userEvent.clear(within(form).getByLabelText('Closes'));
    await userEvent.type(within(form).getByLabelText('Closes'), '12:30');
    await userEvent.click(within(form).getByRole('button', { name: 'Save shift' }));
    await expect(await within(form).findByRole('alert')).toHaveTextContent('It must close after it opens.');
  },
};

export const AddShift: Story = {
  beforeEach: ({ msw }) => {
    msw.use(RESTAURANT_SETUP, SHIFT_ADDED);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Add shift on Monday' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Save shift' }));
    await waitFor(() => expect(canvas.queryByRole('form', { name: 'New shift on Monday' })).toBeNull());
  },
};

export const ShiftOverlaps: Story = {
  beforeEach: ({ msw }) => {
    msw.use(RESTAURANT_SETUP, SHIFT_OVERLAPS);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Add shift on Tuesday' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Save shift' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent('That overlaps another shift of the same day.');
  },
};

export const RemoveShift: Story = {
  beforeEach: ({ msw }) => {
    msw.use(RESTAURANT_SETUP, SHIFT_REMOVED);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Remove the 13:00 – 16:00 shift on Tuesday' }));
    await expect(canvas.queryByRole('alert')).toBeNull();
  },
};

export const AddTable: Story = {
  beforeEach: ({ msw }) => {
    msw.use(RESTAURANT_SETUP, TABLE_ADDED);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Add table' }));
    const form = canvas.getByRole('form', { name: 'New table' });
    await userEvent.type(within(form).getByLabelText('Code'), 'T9');
    await userEvent.click(within(form).getByRole('button', { name: 'Save table' }));
    await waitFor(() => expect(canvas.queryByRole('form', { name: 'New table' })).toBeNull());
  },
};

export const TableCodeTaken: Story = {
  beforeEach: ({ msw }) => {
    msw.use(RESTAURANT_SETUP, TABLE_CODE_TAKEN);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Add table' }));
    const form = canvas.getByRole('form', { name: 'New table' });
    await userEvent.type(within(form).getByLabelText('Code'), 'T4');
    await userEvent.click(within(form).getByRole('button', { name: 'Save table' }));
    await expect(await within(form).findByRole('alert')).toHaveTextContent('There is already a table with that code.');
  },
};

export const EditTable: Story = {
  beforeEach: ({ msw }) => {
    msw.use(RESTAURANT_SETUP);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Edit table T4' }));
    await expect(canvas.getByRole('form', { name: 'Edit table T4' })).toBeVisible();
    await expect(canvas.getByLabelText('Code')).toHaveValue('T4');
  },
};

export const RemoveTable: Story = {
  beforeEach: ({ msw }) => {
    msw.use(RESTAURANT_SETUP, TABLE_REMOVED);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Remove table T4' }));
    const confirm = canvas.getByRole('group', { name: 'Remove table T4?' });
    await userEvent.click(within(confirm).getByRole('button', { name: 'Yes, remove the table' }));
    await expect(within(confirm).queryByRole('alert')).toBeNull();
  },
};

export const RemoveTableWithReservations: Story = {
  beforeEach: ({ msw }) => {
    msw.use(RESTAURANT_SETUP, TABLE_HAS_RESERVATIONS);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Remove table T4' }));
    const confirm = canvas.getByRole('group', { name: 'Remove table T4?' });
    await userEvent.click(within(confirm).getByRole('button', { name: 'Yes, remove the table' }));
    await expect(await within(confirm).findByRole('alert')).toHaveTextContent('It has reservations to come');
  },
};

export const RefusalDoesNotStick: Story = {
  beforeEach: ({ msw }) => {
    msw.use(RESTAURANT_SETUP, TABLE_CODE_TAKEN);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Add table' }));
    const form = canvas.getByRole('form', { name: 'New table' });
    await userEvent.type(within(form).getByLabelText('Code'), 'T4');
    await userEvent.click(within(form).getByRole('button', { name: 'Save table' }));
    await within(form).findByRole('alert');
    await userEvent.click(within(form).getByRole('button', { name: 'Cancel' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Add table' }));
    await expect(canvas.queryByRole('alert')).toBeNull();
  },
};

export const RemovalRefusalStaysOnItsTable: Story = {
  beforeEach: ({ msw }) => {
    msw.use(RESTAURANT_SETUP, TABLE_HAS_RESERVATIONS);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Remove table T4' }));
    const confirm = canvas.getByRole('group', { name: 'Remove table T4?' });
    await userEvent.click(within(confirm).getByRole('button', { name: 'Yes, remove the table' }));
    await within(confirm).findByRole('alert');
    await userEvent.click(canvas.getByRole('button', { name: 'Remove table T1' }));
    const other = canvas.getByRole('group', { name: 'Remove table T1?' });
    await expect(within(other).queryByRole('alert')).toBeNull();
  },
};
