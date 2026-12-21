export type ConditionType =
  | 'projectId'
  | 'projectType'
  | 'organizationId'
  | 'projectGroupId'
  | 'funder'
  | 'otherFunder'
  | 'serviceTypeId'
  | 'serviceCategoryId';

// Mirrors Hmis::Form::Instance#validate_project_group_restrictions, plus the
// existing rule that a rule targets one entity (project, organization or group).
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
