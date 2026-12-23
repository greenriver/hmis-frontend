import {
  DataCollectedAbout,
  FormRole,
  FormRuleInput,
  FundingSource,
  ProjectType,
} from '@/types/gqlTypes';

export type ConditionType =
  | 'projectId'
  | 'projectType'
  | 'organizationId'
  | 'projectGroupId'
  | 'funder'
  | 'otherFunder'
  | 'serviceTypeId'
  | 'serviceCategoryId';

export interface RuleCondition {
  conditionType: ConditionType;
  value: string;
}

// Mirrors Instance#validate_project_group_restrictions and the group one-target
// check in Mutations::CreateFormRule.
export const conflictsWithProjectGroup: ConditionType[] = [
  'projectId',
  'organizationId',
  'projectType',
  'funder',
  'otherFunder',
];

export const conditionsConflict = (a: ConditionType, b: ConditionType) =>
  (a === 'projectGroupId' && conflictsWithProjectGroup.includes(b)) ||
  (b === 'projectGroupId' && conflictsWithProjectGroup.includes(a));

// Types not used by another row and not in conflict with another row's type.
// Pass the row's own type as `except` to list what that row can switch to.
export const availableConditionTypes = (
  allTypes: ConditionType[],
  usedTypes: ConditionType[],
  except?: ConditionType
): ConditionType[] => {
  const others = usedTypes.filter((type) => type !== except);
  return allTypes.filter(
    (type) =>
      !others.includes(type) &&
      !others.some((other) => conditionsConflict(type, other))
  );
};

export const buildFormRuleInput = ({
  ruleConditions,
  formRole,
  dataCollectedAbout,
  serviceConditionType,
  serviceConditionValue,
}: {
  ruleConditions: RuleCondition[];
  formRole: FormRole;
  dataCollectedAbout: DataCollectedAbout;
  serviceConditionType: 'serviceCategoryId' | 'serviceTypeId';
  serviceConditionValue: string;
}): FormRuleInput => {
  const conditions: Partial<Record<ConditionType, string>> = {};
  ruleConditions.forEach(
    ({ conditionType, value }) => (conditions[conditionType] = value)
  );

  return {
    projectId: conditions.projectId,
    projectType: conditions.projectType as ProjectType,
    organizationId: conditions.organizationId,
    projectGroupId: conditions.projectGroupId,
    funder: conditions.funder as FundingSource,
    otherFunder: conditions.otherFunder as FundingSource,
    serviceTypeId: conditions.serviceTypeId,
    serviceCategoryId: conditions.serviceCategoryId,
    // Service rules carry the service they collect; every other role carries a
    // client type instead, which service form resolution would never read.
    ...(formRole === FormRole.Service
      ? { [serviceConditionType]: serviceConditionValue }
      : { dataCollectedAbout }),
  };
};
