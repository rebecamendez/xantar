import type { Meta, StoryObj } from '@storybook/react-vite';

import { Pottery } from './pottery';

const meta = {
  title: 'Components/Brand/Pottery',
  component: Pottery,
  tags: ['autodocs'],
  args: { piece: 'pot', className: 'w-60' },
  decorators: [
    (Story) => (
      <div className="w-fit rounded-control bg-muted p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Pottery>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Pot: Story = {};

export const Jug: Story = { args: { piece: 'jug' } };

export const Bowl: Story = { args: { piece: 'bowl' } };
