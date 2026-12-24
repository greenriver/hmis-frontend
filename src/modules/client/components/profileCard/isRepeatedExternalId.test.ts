import { describe, expect, it } from 'vitest';

import { isRepeatedExternalId } from './isRepeatedExternalId';
import { ExternalIdentifier, ExternalIdentifierType } from '@/types/gqlTypes';

const externalId = (
  type: ExternalIdentifierType,
  label: string,
  identifier: string
): ExternalIdentifier => ({ id: identifier, type, label, identifier });

const repeatedRows = (externalIds: ExternalIdentifier[]) =>
  externalIds.map((_, index) => isRepeatedExternalId(externalIds, index));

describe('isRepeatedExternalId', () => {
  it('marks later rows of the same built-in type as repeated', () => {
    expect(
      repeatedRows([
        externalId(ExternalIdentifierType.PersonalId, 'Personal ID', '1'),
        externalId(ExternalIdentifierType.MciId, 'MCI ID', '2'),
        externalId(ExternalIdentifierType.MciId, 'MCI ID', '3'),
      ])
    ).toEqual([false, false, true]);
  });

  it('starts a new group when the configured type label changes', () => {
    expect(
      repeatedRows([
        externalId(ExternalIdentifierType.ExternalId, 'Legacy ID (A)', '1'),
        externalId(ExternalIdentifierType.ExternalId, 'Legacy ID (A)', '2'),
        externalId(ExternalIdentifierType.ExternalId, 'Legacy ID (B)', '3'),
      ])
    ).toEqual([false, true, false]);
  });

  it('starts a new group when the type changes and the label stays the same', () => {
    expect(
      repeatedRows([
        externalId(ExternalIdentifierType.MciId, 'MCI ID', '1'),
        externalId(ExternalIdentifierType.ExternalId, 'MCI ID', '2'),
      ])
    ).toEqual([false, false]);
  });
});
