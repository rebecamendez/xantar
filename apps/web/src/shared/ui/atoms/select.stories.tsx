import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select';

const ZONES = [
  { value: 'terrace', label: 'Terrace' },
  { value: 'indoor', label: 'Indoor' },
];

const meta = {
  title: 'Components/Forms/Select',
  component: Select,
  tags: ['autodocs'],
  args: { onValueChange: fn() },
  render: (args) => (
    <Select items={ZONES} {...args}>
      <SelectTrigger aria-label="Zone" className="w-48">
        <SelectValue placeholder="Choose a zone" />
      </SelectTrigger>
      <SelectContent>
        {ZONES.map((zone) => (
          <SelectItem key={zone.value} value={zone.value}>
            {zone.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('combobox', { name: 'Zone' })).toBeDisabled();
  },
};

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('combobox', { name: 'Zone' }));
    await userEvent.click(await within(document.body).findByRole('option', { name: 'Terrace' }));
    await expect(args.onValueChange).toHaveBeenCalledWith('terrace', expect.anything());
    await waitFor(() => expect(within(document.body).queryByRole('listbox')).not.toBeInTheDocument());
  },
};
