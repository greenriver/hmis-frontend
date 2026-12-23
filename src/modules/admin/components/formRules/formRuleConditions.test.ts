import { describe, expect, it } from 'vitest';
import {
  availableConditionTypes,
  buildFormRuleInput,
  ConditionType,
} from './formRuleConditions';
import { DataCollectedAbout, FormRole } from '@/types/gqlTypes';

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
  it('offers only service type once a project group is used', () => {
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

describe('buildFormRuleInput', () => {
  it('maps a project group condition to projectGroupId only, with the client type', () => {
    const result = buildFormRuleInput({
      ruleConditions: [{ conditionType: 'projectGroupId', value: '7' }],
      formRole: FormRole.Enrollment,
      dataCollectedAbout: DataCollectedAbout.AllClients,
      serviceConditionType: 'serviceCategoryId',
      serviceConditionValue: '',
    });
    expect(result.projectGroupId).toBe('7');
    expect(result.dataCollectedAbout).toBe(DataCollectedAbout.AllClients);
    expect(result.projectId).toBeUndefined();
    expect(result.organizationId).toBeUndefined();
    expect(result.projectType).toBeUndefined();
    expect(result.funder).toBeUndefined();
    expect(result.otherFunder).toBeUndefined();
  });

  it.each(['serviceCategoryId', 'serviceTypeId'] as const)(
    'sets %s and omits the client type for a service form',
    (serviceConditionType) => {
      const result = buildFormRuleInput({
        ruleConditions: [{ conditionType: 'projectGroupId', value: '7' }],
        formRole: FormRole.Service,
        dataCollectedAbout: DataCollectedAbout.AllClients,
        serviceConditionType,
        serviceConditionValue: '3',
      });
      expect(result[serviceConditionType]).toBe('3');
      expect(result.projectGroupId).toBe('7');
      expect(result).not.toHaveProperty('dataCollectedAbout');
    }
  );
});
