interface Args {
  mciEnabled: boolean;
  externalIdLabels: string[];
  additionalFields?: string[];
}

// NOTE: we should use translations for variations (like adding MCI ID) but its not set up yet for multiple envs

const defaultPlaceholder = 'Search by name, DOB, SSN, or Personal ID';

// NOTE: description should match actual behavior of ClientSearch concern in the warehouse
const defaultHelper =
  'Search by name, DOB (mm/dd/yyyy), SSN (xxx-yy-zzzz), Warehouse ID, or Personal ID.';

export const getClientSearchText = ({
  mciEnabled,
  externalIdLabels,
  additionalFields = [],
}: Args): { placeholder: string; helper: string } => {
  const extraIds = [
    ...(mciEnabled ? ['MCI ID'] : []),
    ...externalIdLabels,
    ...additionalFields,
  ];

  const withExtraIds = (text: string) => {
    if (extraIds.length === 0) return text;

    const list = [
      'Personal ID',
      ...extraIds.slice(0, -1),
      `or ${extraIds[extraIds.length - 1]}`,
    ].join(', ');
    // A replacer function keeps `$` in a label literal
    return text.replace('or Personal ID', () => list);
  };

  return {
    placeholder: withExtraIds(defaultPlaceholder),
    helper: withExtraIds(defaultHelper),
  };
};
