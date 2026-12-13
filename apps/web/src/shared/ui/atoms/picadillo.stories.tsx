import type { Meta, StoryObj } from '@storybook/react-vite';

import { Picadillo } from './picadillo';

const meta = {
  title: 'Components/Brand/Picadillo',
  component: Picadillo,
  tags: ['autodocs'],
} satisfies Meta<typeof Picadillo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Strip: Story = {};

export const Rounded: Story = { args: { className: 'h-24 rounded-control' } };
