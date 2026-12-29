import { describe, expect, it } from 'vitest';

import { getClientSearchText } from './clientSearchText';

describe('getClientSearchText', () => {
  it('lists the built-in search fields without MCI or external ID labels', () => {
    expect(
      getClientSearchText({ mciEnabled: false, externalIdLabels: [] })
    ).toEqual({
      placeholder: 'Search by name, DOB, SSN, or Personal ID',
      helper:
        'Search by name, DOB (mm/dd/yyyy), SSN (xxx-yy-zzzz), Warehouse ID, or Personal ID.',
    });
  });

  it('adds MCI ID when MCI is enabled', () => {
    expect(
      getClientSearchText({ mciEnabled: true, externalIdLabels: [] })
    ).toEqual({
      placeholder: 'Search by name, DOB, SSN, Personal ID, or MCI ID',
      helper:
        'Search by name, DOB (mm/dd/yyyy), SSN (xxx-yy-zzzz), Warehouse ID, Personal ID, or MCI ID.',
    });
  });

  it('adds one external ID label as the last search field', () => {
    expect(
      getClientSearchText({
        mciEnabled: false,
        externalIdLabels: ['Legacy ID (A)'],
      }).placeholder
    ).toEqual('Search by name, DOB, SSN, Personal ID, or Legacy ID (A)');
  });

  it('adds external ID labels in the order given', () => {
    expect(
      getClientSearchText({
        mciEnabled: false,
        externalIdLabels: ['Legacy ID (A)', 'Legacy ID (B)'],
      })
    ).toEqual({
      placeholder:
        'Search by name, DOB, SSN, Personal ID, Legacy ID (A), or Legacy ID (B)',
      helper:
        'Search by name, DOB (mm/dd/yyyy), SSN (xxx-yy-zzzz), Warehouse ID, Personal ID, Legacy ID (A), or Legacy ID (B).',
    });
  });

  it('keeps `$` sequences in a label literal', () => {
    expect(
      getClientSearchText({ mciEnabled: false, externalIdLabels: ['ID $&'] })
        .placeholder
    ).toEqual('Search by name, DOB, SSN, Personal ID, or ID $&');
  });

  it('lists MCI ID before external ID labels', () => {
    expect(
      getClientSearchText({
        mciEnabled: true,
        externalIdLabels: ['Legacy ID (A)'],
      }).placeholder
    ).toEqual(
      'Search by name, DOB, SSN, Personal ID, MCI ID, or Legacy ID (A)'
    );
  });

  it('lists additional fields after MCI ID and external ID labels', () => {
    expect(
      getClientSearchText({
        mciEnabled: true,
        externalIdLabels: ['Legacy ID (A)'],
        additionalFields: ['Enrollment ID'],
      }).placeholder
    ).toEqual(
      'Search by name, DOB, SSN, Personal ID, MCI ID, Legacy ID (A), or Enrollment ID'
    );
  });

  it('leaves out MCI ID when MCI is disabled and there are additional fields', () => {
    expect(
      getClientSearchText({
        mciEnabled: false,
        externalIdLabels: [],
        additionalFields: ['Enrollment ID'],
      }).placeholder
    ).toEqual('Search by name, DOB, SSN, Personal ID, or Enrollment ID');
  });
});
