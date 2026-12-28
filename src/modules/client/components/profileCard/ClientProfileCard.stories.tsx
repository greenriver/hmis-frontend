import { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, waitFor, within } from '@storybook/test';

import ClientProfileCard from './ClientProfileCard';

import {
  clientImageLookupMock,
  getClientPermissionMocks,
  getRootPermissionsMock,
  RITA_ACKROYD,
} from '@/test/__mocks__/requests';
import { ClientFieldsFragment, ExternalIdentifierType } from '@/types/gqlTypes';

export default {
  component: ClientProfileCard,
  parameters: {
    apolloClient: {
      mocks: [
        getRootPermissionsMock,
        getClientPermissionMocks,
        clientImageLookupMock,
      ],
    },
  },
} as Meta<typeof ClientProfileCard>;

type Story = StoryObj<typeof ClientProfileCard>;

export const Default: Story = {
  args: { client: RITA_ACKROYD as ClientFieldsFragment },
};

export const WithFewerDetails: Story = {
  args: {
    client: {
      ...RITA_ACKROYD,
      pronouns: [],
      ssn: null,
      dob: null,
    } as ClientFieldsFragment,
  },
};

export const WithRestrictedAccess: Story = {
  args: {
    client: {
      ...RITA_ACKROYD,
      restricted: true,
    } as ClientFieldsFragment,
  },
};

const externalId = (label: string, identifier: string) => ({
  __typename: 'ExternalIdentifier' as const,
  id: `${label}:${identifier}`,
  identifier,
  url: null,
  type: ExternalIdentifierType.ExternalId,
  label,
});

export const WithConfiguredExternalIds: Story = {
  args: {
    client: {
      ...RITA_ACKROYD,
      externalIds: [
        ...RITA_ACKROYD.externalIds,
        externalId('Legacy ID (A)', '48481'),
        externalId('Legacy ID (A)', '48482'),
        externalId('Legacy ID (B)', '51515'),
      ],
    } as ClientFieldsFragment,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Client IDs' })
    );
    await waitFor(() => expect(canvas.getByText('48482')).toBeVisible());
    await expect(canvas.getAllByText('Legacy ID (A)')).toHaveLength(1);
    await expect(canvas.getAllByText('Legacy ID (B)')).toHaveLength(1);
  },
};
