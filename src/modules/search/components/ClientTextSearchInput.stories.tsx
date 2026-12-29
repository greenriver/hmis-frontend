import { Meta, StoryObj } from '@storybook/react';
import { expect, within } from '@storybook/test';

import ClientTextSearchInput from './ClientTextSearchInput';

import { getGlobalFeatureFlagsMock } from '@/test/__mocks__/requests';

export default {
  component: ClientTextSearchInput,
  args: { value: '', onChange: () => {} },
} as Meta<typeof ClientTextSearchInput>;

type Story = StoryObj<typeof ClientTextSearchInput>;

export const WithExternalIdLabel: Story = {
  parameters: {
    apolloClient: {
      mocks: [
        {
          ...getGlobalFeatureFlagsMock,
          result: {
            data: {
              globalFeatureFlags: {
                ...getGlobalFeatureFlagsMock.result.data.globalFeatureFlags,
                clientExternalIdLabels: ['Legacy ID (A)'],
              },
            },
          },
        },
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByPlaceholderText(
        'Search by name, DOB, SSN, Personal ID, or Legacy ID (A)'
      )
    ).toBeVisible();
  },
};
