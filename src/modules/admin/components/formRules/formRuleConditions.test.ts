import { describe, expect, it } from 'vitest';
import { availableConditionTypes, ConditionType } from './formRuleConditions';

const allTypes: ConditionType[] = [
  'projectId',
  'projectType',
  'organizationId',
  'projectGroupId',
  'funder',
  'otherFunder',
  'serviceTypeId',
];

describe('availableConditionTypes', () => {
  it('offers only non-conflicting types once a project group is used', () => {
    const result = availableConditionTypes(allTypes, ['projectGroupId']);
    expect(result).toEqual(['serviceTypeId']);
  });

  it('leaves out project group once project type is used', () => {
    const result = availableConditionTypes(allTypes, ['projectType']);
    expect(result).not.toContain('projectGroupId');
    expect(result).toContain('funder');
  });

  it('keeps a row able to select its own project group type', () => {
    const result = availableConditionTypes(
      allTypes,
      ['projectGroupId'],
      'projectGroupId'
    );
    expect(result).toContain('projectGroupId');
  });
});
