import {
  Alert,
  Box,
  Card,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';
import { Stack } from '@mui/system';
import React, { useCallback, useMemo, useState } from 'react';
import CardGroup, { RemovableCard } from '@/components/elements/CardGroup';
import CommonDialog from '@/components/elements/CommonDialog';
import theme from '@/config/theme';
import { useIsMobile } from '@/hooks/useIsMobile';
import { BaseFormRule } from '@/modules/admin/components/formRules/FormRule';
import FormRuleCondition from '@/modules/admin/components/formRules/FormRuleCondition';
import FormDialogActionContent from '@/modules/form/components/FormDialogActionContent';
import FormSelect from '@/modules/form/components/FormSelect';
import { usePickList } from '@/modules/form/hooks/usePickList';
import { isPickListOption } from '@/modules/form/types';
import { localResolvePickList } from '@/modules/form/util/formUtil';
import {
  DataCollectedAbout,
  FormRole,
  FormRuleInput,
  FundingSource,
  ItemType,
  PickListOption,
  PickListType,
  ProjectType,
  useCreateFormRuleMutation,
} from '@/types/gqlTypes';

const dataCollectedAboutPickList =
  localResolvePickList('DataCollectedAbout') || [];

const projectTypePickList = localResolvePickList('ProjectType');
const funderPickList = localResolvePickList('FundingSource');

export interface RuleCondition {
  conditionType: ConditionType;
  value: string;
}

export type ConditionType =
  | 'projectId'
  | 'projectType'
  | 'organizationId'
  | 'projectGroupId'
  | 'funder'
  | 'otherFunder'
  | 'serviceTypeId'
  | 'serviceCategoryId';

// A Project Group rule can't be combined with these conditions.
const conflictsWithProjectGroup: ConditionType[] = [
  'projectId',
  'organizationId',
  'projectType',
  'funder',
  'otherFunder',
];

const conditionsConflict = (a: ConditionType, b: ConditionType) =>
  (a === 'projectGroupId' && conflictsWithProjectGroup.includes(b)) ||
  (b === 'projectGroupId' && conflictsWithProjectGroup.includes(a));

interface Props {
  open: boolean;
  onClose: VoidFunction;
  formId: string;
  formTitle: string;
  formRole: FormRole;
  managedInVersionControl: boolean;
}

const NewFormRuleDialog: React.FC<Props> = ({
  open,
  onClose,
  formId,
  formTitle,
  formRole,
  managedInVersionControl,
}) => {
  // Form state for the rule
  const [dataCollectedAbout, setDataCollectedAbout] =
    useState<DataCollectedAbout>(DataCollectedAbout.AllClients);
  const [ruleConditions, setRuleConditions] = useState<RuleCondition[]>([]);
  const [serviceConditionType, setServiceConditionType] = useState<
    'serviceCategoryId' | 'serviceTypeId'
  >('serviceCategoryId');
  const [serviceConditionValue, setServiceConditionValue] =
    useState<string>('');

  // The form rule input itself is derived from form state
  const rule: FormRuleInput = useMemo(() => {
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
  }, [
    dataCollectedAbout,
    ruleConditions,
    serviceConditionType,
    serviceConditionValue,
    formRole,
  ]);

  const [validationError, setValidationError] = useState<string>();

  const onCloseDialog = useCallback(() => {
    onClose();
    // Null out the form values
    setDataCollectedAbout(DataCollectedAbout.AllClients);
    setRuleConditions([]);
    setValidationError(undefined);
  }, [onClose]);

  const [createFormRule, { loading, error }] = useCreateFormRuleMutation({
    awaitRefetchQueries: true,
    // Refetch this form's rules and projectMatches, so both tables reflect the new rule
    refetchQueries: ['GetFormRules', 'GetFormProjectMatches'],
    onCompleted: (data) => {
      if (data.createFormRule?.formRule) {
        onCloseDialog();
      } else if (data.createFormRule?.errors?.length) {
        setValidationError(data.createFormRule.errors[0].fullMessage);
      }
    },
  });

  const handleSubmit = () => {
    let error: string | undefined = undefined;
    if (formRole === FormRole.Service) {
      if (!(rule.serviceCategoryId || rule.serviceTypeId)) {
        error = 'One of either Service Category or Service Type is required';
      }
    }

    setValidationError(error);
    if (!error) {
      // drop empty string values from rule object (eg { projectId: '' })
      const cleaned = Object.fromEntries(
        Object.entries(rule).map(([k, v]) => [k, v || undefined])
      );
      createFormRule({
        variables: { input: { input: cleaned, definitionId: formId } },
      });
    }
  };

  const serviceConditionTypePickList = [
    { code: 'serviceTypeId', label: 'Service Type' },
    { code: 'serviceCategoryId', label: 'Service Category' },
  ];

  const { pickList: projectGroupList } = usePickList({
    item: {
      linkId: 'fake',
      type: ItemType.Choice,
      pickListReference: PickListType.ProjectGroup,
    },
  });
  const hasProjectGroups = !!projectGroupList && projectGroupList.length > 0;

  const { conditionTypePickList, conditionsAvailableFor } = useMemo(() => {
    const pickList: PickListOption[] = [
      { code: 'projectId', label: 'Project' },
      { code: 'projectType', label: 'Project Type' },
      { code: 'organizationId', label: 'Organization' },
      ...(hasProjectGroups
        ? [{ code: 'projectGroupId', label: 'Project Group' }]
        : []),
      { code: 'funder', label: 'Funding Source' },
      { code: 'otherFunder', label: 'Local or Other Funding Source' },
    ];

    // Types not used by another row and not in conflict with another row's type.
    // Pass the row's own type as `except` to list what that row can switch to.
    const conditionsAvailableFor = (
      except?: ConditionType
    ): ConditionType[] => {
      const others = ruleConditions
        .map((condition) => condition.conditionType)
        .filter((conditionType) => conditionType !== except);
      return pickList
        .map((option) => option.code as ConditionType)
        .filter(
          (conditionType) =>
            !others.includes(conditionType) &&
            !others.some((other) => conditionsConflict(conditionType, other))
        );
    };

    return { conditionTypePickList: pickList, conditionsAvailableFor };
  }, [ruleConditions, hasProjectGroups]);

  const conditionsAvailable = conditionsAvailableFor();

  const { pickList: projectList } = usePickList({
    item: {
      linkId: 'fake',
      type: ItemType.Choice,
      pickListReference: PickListType.Project,
    },
  });

  const { pickList: orgList } = usePickList({
    item: {
      linkId: 'fake',
      type: ItemType.Choice,
      pickListReference: PickListType.Organization,
    },
  });

  // Logic for Service Type / Service Category picklists:
  // - If this is the default service form (managed in version control), show only HUD services.
  // - Otherwise, show only custom services.
  const { serviceTypePickListReference, serviceCategoryPickListReference } =
    useMemo(() => {
      if (managedInVersionControl)
        return {
          serviceTypePickListReference: PickListType.HudServiceTypes,
          serviceCategoryPickListReference: PickListType.HudServiceCategories,
        };
      return {
        serviceTypePickListReference: PickListType.CustomServiceTypes,
        serviceCategoryPickListReference: PickListType.CustomServiceCategories,
      };
    }, [managedInVersionControl]);

  const { pickList: serviceTypePickList } = usePickList({
    item: {
      linkId: 'fake',
      type: ItemType.Choice,
      pickListReference: serviceTypePickListReference,
    },
  });

  const { pickList: serviceCategoryPickList } = usePickList({
    item: {
      linkId: 'fake',
      type: ItemType.Choice,
      pickListReference: serviceCategoryPickListReference,
    },
  });

  const { pickList: otherFunderPickList } = usePickList({
    item: {
      linkId: 'fake',
      type: ItemType.Choice,
      pickListReference: PickListType.OtherFunders,
    },
  });

  const pickListMap: Record<ConditionType, PickListOption[]> = {
    projectType: projectTypePickList || [],
    funder: funderPickList || [],
    otherFunder: otherFunderPickList || [],
    organizationId: orgList || [],
    projectGroupId: projectGroupList || [],
    projectId: projectList || [],
    serviceTypeId: serviceTypePickList || [],
    serviceCategoryId: serviceCategoryPickList || [],
  };

  // Store the strings corresponding to the current project/org/etc. so we can display in the FormRule chip
  const projectName = useMemo(() => {
    if (!projectList || !rule.projectId) return;
    return projectList.find((option) => option.code === rule.projectId)?.label;
  }, [projectList, rule.projectId]);
  const organizationName = useMemo(() => {
    if (!orgList || !rule.organizationId) return;
    return orgList.find((option) => option.code === rule.organizationId)?.label;
  }, [orgList, rule.organizationId]);
  const projectGroupName = useMemo(() => {
    if (!projectGroupList || !rule.projectGroupId) return;
    return projectGroupList.find(
      (option) => option.code === rule.projectGroupId
    )?.label;
  }, [projectGroupList, rule.projectGroupId]);
  const serviceTypeName = useMemo(() => {
    if (!serviceTypePickList || !rule.serviceTypeId) return;
    return serviceTypePickList.find(
      (option) => option.code === rule.serviceTypeId
    )?.label;
  }, [serviceTypePickList, rule.serviceTypeId]);
  const serviceCategoryName = useMemo(() => {
    if (!serviceCategoryPickList || !rule.serviceCategoryId) return;
    return serviceCategoryPickList.find(
      (option) => option.code === rule.serviceCategoryId
    )?.label;
  }, [serviceCategoryPickList, rule.serviceCategoryId]);

  const isTiny = useIsMobile('sm');

  if (error) throw error;

  return (
    <CommonDialog
      open={open}
      maxWidth='md'
      fullWidth
      fullScreen={isTiny}
      onClose={onCloseDialog}
    >
      <DialogTitle>
        New rule for: <b>{formTitle}</b>
      </DialogTitle>
      <DialogContent>
        <Stack gap={2} sx={{ my: 2 }}>
          <Card
            sx={{ backgroundColor: theme.palette.background.default, p: 2 }}
          >
            <BaseFormRule
              dataCollectedAbout={rule.dataCollectedAbout || undefined}
              projectType={rule.projectType || undefined}
              funder={rule.funder || undefined}
              otherFunder={rule.otherFunder || undefined}
              projectName={projectName || undefined}
              organizationName={organizationName || undefined}
              projectGroupName={projectGroupName || undefined}
              serviceTypeName={serviceTypeName || undefined}
              serviceCategoryName={serviceCategoryName || undefined}
              formRole={formRole}
            />
          </Card>
          {validationError && <Alert severity='error'>{validationError}</Alert>}
          {formRole === FormRole.Service && (
            <Box
              sx={{
                backgroundColor: theme.palette.grey[100],
                borderRadius: 1,
                py: 1,
                px: 2,
              }}
            >
              <FormRuleCondition
                prefixText='Collects'
                joiningText={'of'}
                index={ruleConditions.length > 0 ? 1 : undefined}
                conditionType={serviceConditionType}
                conditionTypePickList={serviceConditionTypePickList}
                setConditionType={(conditionType) => {
                  setServiceConditionType(
                    conditionType as 'serviceTypeId' | 'serviceCategoryId'
                  );
                  setServiceConditionValue('');
                }}
                value={serviceConditionValue || ''}
                setValue={(conditionValue) =>
                  setServiceConditionValue(conditionValue)
                }
                valuePickList={pickListMap[serviceConditionType]}
                valueError={
                  !!validationError &&
                  !rule.serviceCategoryId &&
                  !rule.serviceTypeId
                }
              />
            </Box>
          )}
          {formRole !== FormRole.Service && (
            <FormSelect
              label='Applies to client type'
              sx={{ flexGrow: 1 }}
              value={{ code: dataCollectedAbout }}
              options={dataCollectedAboutPickList}
              onChange={(_event, option) => {
                if (isPickListOption(option)) {
                  setDataCollectedAbout(option.code as DataCollectedAbout);
                }
              }}
            />
          )}
        </Stack>
        <CardGroup
          onAddItem={() => {
            if (conditionsAvailable.length > 0) {
              setRuleConditions([
                ...ruleConditions,
                {
                  conditionType: conditionsAvailable[0],
                  value: '',
                },
              ]);
            }
          }}
          addItemText='Add Condition'
          disableAdd={conditionsAvailable.length === 0}
        >
          {ruleConditions.map((condition, index) => {
            const { conditionType, value } = condition;

            let conditionTypeIndex;
            if (formRole === FormRole.Service) {
              conditionTypeIndex = index + 2;
            } else if (ruleConditions.length > 1) {
              conditionTypeIndex = index + 1;
            }

            return (
              <RemovableCard
                key={conditionType}
                onRemove={() => {
                  setRuleConditions(
                    ruleConditions.filter(
                      (condition) => condition.conditionType !== conditionType
                    )
                  );
                }}
                removeTooltip={'Remove Condition'}
                sx={{
                  backgroundColor: theme.palette.grey[100],
                  border: 0,
                  py: 1,
                }}
              >
                <FormRuleCondition
                  prefixText={index === 0 ? 'If' : 'And'}
                  index={conditionTypeIndex}
                  conditionType={conditionType}
                  conditionTypePickList={conditionTypePickList.filter(
                    (option) =>
                      conditionsAvailableFor(conditionType).includes(
                        option.code as ConditionType
                      )
                  )}
                  setConditionType={(newConditionType: ConditionType) => {
                    setRuleConditions(
                      ruleConditions.map((condition) => {
                        if (condition.conditionType === conditionType) {
                          return {
                            conditionType: newConditionType,
                            value: '',
                          };
                        } else {
                          return condition;
                        }
                      })
                    );
                  }}
                  value={value || ''}
                  valuePickList={pickListMap[conditionType]}
                  setValue={(conditionValue) => {
                    setRuleConditions(
                      ruleConditions.map((condition) => {
                        if (condition.conditionType === conditionType) {
                          return {
                            ...condition,
                            value: conditionValue,
                          };
                        } else {
                          return condition;
                        }
                      })
                    );
                  }}
                />
              </RemovableCard>
            );
          })}
        </CardGroup>
      </DialogContent>
      <DialogActions>
        <FormDialogActionContent
          submitButtonText='Create Rule'
          onSubmit={handleSubmit}
          onDiscard={onCloseDialog}
          submitLoading={loading}
        />
      </DialogActions>
    </CommonDialog>
  );
};

export default NewFormRuleDialog;
