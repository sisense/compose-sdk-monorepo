import type { Meta, StoryObj } from '@storybook/react-vite';

import { NoResultsOverlay } from '../no-results-overlay';

const meta: Meta<typeof NoResultsOverlay> = {
  title: 'Visualizations/NoResultsOverlay',
  component: NoResultsOverlay,
  args: { iconType: 'column', isTitleVisible: true },
  decorators: [
    (Story) => (
      <div style={{ width: 320, height: 180, position: 'relative' }}>
        <Story />
      </div>
    ),
  ],
};
export default meta;

type Story = StoryObj<typeof NoResultsOverlay>;

export const WithTitle: Story = {};

/** The icon alone, for a small preview where the title would not fit. */
export const IconOnly: Story = {
  args: { isTitleVisible: false },
};
