import { LoadingButton } from '@mui/lab';
import { Alert, Box, Button, Divider, Stack, Typography } from '@mui/material';
import { isNil, omitBy, startCase } from 'lodash-es';
import React, {
  Dispatch,
  SetStateAction,
  useCallback,
  useEffect,
  useMemo,
} from 'react';
import { DeepPartial, useForm } from 'react-hook-form';
import { v4 } from 'uuid';
import FormEditorItemPreview from '../FormEditorItemPreview';
import SystemFieldChip from '../SystemFieldChip';
import AutofillProperties from './conditionals/AutofillProperties';
import InitialValue from './conditionals/InitialValue';
import ManageEnableWhen from './conditionals/ManageEnableWhen';
import ValueBounds from './conditionals/ValueBounds';
import RequiredOptionalRadio from './RequiredOptionalRadio';
import Section from './Section';
import { CommonLabeledTextBlock } from '@/components/elements/CommonLabeledTextBlock';
import { scrollToElement } from '@/hooks/useScrollToHash';
import ErrorAlert from '@/modules/errors/components/ErrorAlert';
import { hasErrors } from '@/modules/errors/util';
import ControlledCheckbox from '@/modules/form/components/rhf/ControlledCheckbox';
import ControlledMultiSelect from '@/modules/form/components/rhf/ControlledMultiSelect';
import ControlledSelect from '@/modules/form/components/rhf/ControlledSelect';
import ControlledTextInput from '@/modules/form/components/rhf/ControlledTextInput';
import SaveSlide from '@/modules/form/components/SaveSlide';
import {
  getItemMap,
  localResolvePickList,
  MAX_INPUT_AND_LABEL_WIDTH,
} from '@/modules/form/util/formUtil';
import { FORM_ITEM_PALETTE } from '@/modules/formBuilder/components/FormBuilderPalette';
import ManagePickListOptions from '@/modules/formBuilder/components/itemEditor/pickLists/ManagePickListOptions';
import { useUpdateForm } from '@/modules/formBuilder/components/useUpdateForm';
import {
  BOUNDABLE_ITEM_TYPES,
  determineAutofillField,
  displayLabelForItem,
  getItemCategory,
  ItemCategory,
  slugifyItemLabel,
  updateFormItem,
  validComponentsForType,
} from '@/modules/formBuilder/formBuilderUtil';
import { RootPermissionsFilter } from '@/modules/permissions/PermissionsFilters';
import { useHasRootPermissions } from '@/modules/permissions/useHasPermissionsHooks';
import { HmisEnums } from '@/types/gqlEnums';
import {
  AssessmentRole,
  Component,
  FormDefinitionFieldsForEditorFragment,
  FormDefinitionJson,
  FormItem,
  FormRole,
  PickListType,
  useGetPickListQuery,
  ItemType,
} from '@/types/gqlTypes';

const dataCollectedAboutPickList =
  localResolvePickList('DataCollectedAbout') || [];
const disabledDisplayPickList = Object.keys(HmisEnums.DisabledDisplay).map(
  (key) => ({ code: key, label: startCase(key.toLowerCase()) })
);

const inputSizePickList = Object.keys(HmisEnums.InputSize).map((key) => ({
  code: key,
  label: startCase(key.toLowerCase()),
}));
const errorAlertId = 'formItemPropertyErrors';

const textLabel = (category: ItemCategory) => {
  switch (category) {
    case 'question':
      return 'Label';
    case 'display':
      return 'Display Text';
    case 'group':
      return 'Group Label';
  }
};

interface Props {
  initialItem: FormItem;
  definition: FormDefinitionFieldsForEditorFragment;
  onSuccess: (updatedForm: FormDefinitionJson) => void;
  onDiscard: () => void;
  setDirty: Dispatch<SetStateAction<boolean>>;
}

const FormItemEditor: React.FC<Props> = ({
  initialItem,
  definition,
  onDiscard,
  onSuccess,
  setDirty,
}) => {
  // React Hook Form handlers
  const {
    control,
    getValues,
    setValue,
    handleSubmit,
    watch,
    // TODO: disable interaction with form while formState.isSubmitting
    // TODO: show formState.errors (they show up in fields if configured correctly, but we should also show them at the top)
    formState: { isDirty, dirtyFields },
  } = useForm<DeepPartial<FormItem>>({
    defaultValues: initialItem,
    // TODO: can transform server errors into RHF FieldErrors so they get inlined into the form
    // https://react-hook-form.com/ts#FieldErrors
    // errors: errorState?.errors,
  });

  // Notify parent (drawer) when form state is dirty
  useEffect(() => {
    setDirty(isDirty);
  }, [setDirty, isDirty]);

  const {
    updateForm,
    loading: saveLoading,
    errorState,
  } = useUpdateForm({ formId: definition.id, onSuccess });

  const onSave = useCallback(
    (updatedItem: FormItem, initialLinkId: string) => {
      const newDefinition = updateFormItem(
        definition.definition,
        updatedItem,
        initialLinkId
      );

      updateForm(newDefinition);
    },
    [definition.definition, updateForm]
  );

  // If typename is not present, then this is a new item that hasn't been saved yet.
  const isNewItem = useMemo(() => !initialItem.__typename, [initialItem]);

  // Monitor changes to FormItem fields
  const itemTypeValue = watch('type');
  const itemComponentValue = watch('component');
  const hiddenValue = watch('hidden');
  const hasEnableWhen = !!watch('enableWhen.0');

  const itemCategory = useMemo<ItemCategory>(() => {
    if (!itemTypeValue) return 'question';
    return getItemCategory(itemTypeValue);
  }, [itemTypeValue]);

  const isQuestionItem = itemCategory === 'question';
  const isDisplayItem = itemCategory === 'display';
  const isGroupItem = itemCategory === 'group';

  const isAssessment = useMemo(
    () => (Object.values(AssessmentRole) as [string]).includes(definition.role),
    [definition.role]
  );

  // If the item maps to a fieldName (as opposed to customFieldKey),
  // it is a "system" field. Many of these are HUD fields, but not all.
  // Lock down editing for users who are not super-admins.
  const isSystemField = !!initialItem.mapping?.fieldName;
  const [canAdministrateConfig] = useHasRootPermissions([
    'canAdministrateConfig',
  ]);
  const lockSystemFieldControls = isSystemField && !canAdministrateConfig;

  const componentOverridePicklist = useMemo(() => {
    if (!itemTypeValue) return [];
    return validComponentsForType(itemTypeValue).map((component) => ({
      code: component,
      label: startCase(component.toLowerCase()),
    }));
  }, [itemTypeValue]);

  const itemMap = useMemo(
    () => getItemMap(definition.definition),
    [definition.definition]
  );

  // If a field is marked as "always hidden", clear the enable_when conditions
  useEffect(() => {
    if (hiddenValue) {
      setValue('enableWhen', null);
      setValue('enableBehavior', null);
      setValue('disabledDisplay', null);
    }
  }, [hiddenValue, setValue]);

  // required is only valid on an INPUT_GROUP group; clear it when the component changes away
  useEffect(() => {
    if (
      itemTypeValue === ItemType.Group &&
      itemComponentValue !== Component.InputGroup
    ) {
      setValue('required', null);
    }
  }, [itemTypeValue, itemComponentValue, setValue]);

  // Public external forms enforce "at least one checked" on a required INPUT_GROUP
  const showRequireAtLeastOne =
    definition.role === FormRole.ExternalForm &&
    itemTypeValue === ItemType.Group &&
    itemComponentValue === Component.InputGroup;

  const onLabelBlur = useCallback(
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (!isNewItem) return; // Don't modify LinkID on persisted item

      // When the user edits the label, update the link ID to be a human-readable 'slugified' version of the label.
      // But, don't make an update to the link ID if it has been manually set.
      if (!dirtyFields.linkId && event.target.value) {
        let newLinkId = slugifyItemLabel(event.target.value);

        if (Object.keys(itemMap).includes(newLinkId)) {
          // If the linkId based on the label isn't unique in the form, append a unique string
          newLinkId += '_' + v4().split('-')[0];
        }

        setValue('linkId', newLinkId);
      }
    },
    [dirtyFields, setValue, itemMap, isNewItem]
  );

  // Scroll up to Error Alert if there are validation errors from the backend
  useEffect(() => {
    const element = document.getElementById(errorAlertId);
    if (errorState && hasErrors(errorState) && element) {
      scrollToElement(element);
    }
  }, [errorState]);

  const isSizeEditable = useMemo(() => {
    // TODO - Not all types that don't respect `size` prop are listed here yet
    return (
      itemTypeValue && ![ItemType.File, ItemType.Image].includes(itemTypeValue)
    );
  }, [itemTypeValue]);

  // Disable the "Allow multiple" checkbox if the item already has a custom field mapping
  const disableRepeats = useMemo(
    () => !!initialItem.mapping?.customFieldKey,
    [initialItem.mapping?.customFieldKey]
  );
  const repeatsHelperText = useMemo(() => {
    if (!disableRepeats) return undefined;
    const action = initialItem.repeats ? 'disable' : 'enable';
    return `This cannot be changed, because the item is already mapped to a custom field. To ${action} multiple responses, delete and re-create the item.`;
  }, [disableRepeats, initialItem.repeats]);

  // Picklist for users to power the editorUserIds multi-select (super admin only UI)
  const {
    data: { pickList: userOptions } = {},
    loading: usersLoading,
    error: usersError,
  } = useGetPickListQuery({
    variables: { pickListType: PickListType.Users },
  });
  if (usersError) throw usersError;

  if (!itemTypeValue) throw Error('Item type must be defined');

  return (
    <>
      <Typography variant='cardTitle' component='h2' sx={{ p: 2 }}>
        <Typography variant='overline' color='primary.dark' display='block'>
          {isNewItem ? 'Add New Form item' : 'Edit Form Item'}
        </Typography>
        {isNewItem
          ? `${FORM_ITEM_PALETTE[initialItem.type].displayName} Item`
          : displayLabelForItem(initialItem)}
      </Typography>
      <Divider />
      <form
        // handleSubmit validates input before calling onSubmit
        onSubmit={handleSubmit((item) =>
          onSave(item as FormItem, initialItem.linkId)
        )}
      >
        <Box sx={{ p: 2 }}>
          {itemTypeValue !== ItemType.Group && (
            <Section title='Preview' noDivider>
              <FormEditorItemPreview control={control} />
            </Section>
          )}
        </Box>
        <Box
          sx={{
            '.MuiFormControl-fullWidth': {
              maxWidth: MAX_INPUT_AND_LABEL_WIDTH,
            },
            px: 2,
            pb: 8,
          }}
        >
          <Section
            title='Properties'
            action={
              import.meta.env.MODE === 'development' && (
                // Temp debug button to log form state
                <Button
                  size='small'
                  variant='outlined'
                  sx={{ float: 'right', typography: 'body2' }}
                  onClick={() => {
                    // eslint-disable-next-line @typescript-eslint/naming-convention, prefer-const
                    let { __typename, item, ...vals } = getValues();
                    vals = omitBy(vals, isNil);
                    vals = omitBy(
                      vals,
                      (v) => Array.isArray(v) && v.length === 0
                    );
                    // eslint-disable-next-line no-console
                    console.log(vals);
                  }}
                >
                  debug
                </Button>
              )
            }
          >
            {errorState && hasErrors(errorState) && (
              <Stack gap={1} id={errorAlertId}>
                <ErrorAlert key='errors' errors={errorState.errors} />
              </Stack>
            )}
            {isSystemField && (
              <Alert severity='info' sx={{ mb: 2 }}>
                This question collects a system field.{' '}
                {!canAdministrateConfig && (
                  <>Only display text and layout controls are editable.</>
                )}
                {canAdministrateConfig && (
                  <>
                    As a super-admin, you can edit all properties, but be
                    cautious about changing properties that may affect data
                    collection, such as choices or visibility.
                  </>
                )}
              </Alert>
            )}
            {!lockSystemFieldControls &&
              itemTypeValue === ItemType.Date &&
              isAssessment && (
                <ControlledCheckbox
                  name='assessmentDate'
                  control={control}
                  label='Assessment Date'
                  helperText='If checked, this date will be recorded as the Assessment Date on the assessment'
                />
              )}
            {isQuestionItem && !lockSystemFieldControls && (
              <RequiredOptionalRadio control={control} setValue={setValue} />
            )}
            {showRequireAtLeastOne && (
              <ControlledCheckbox
                name='required'
                control={control}
                label='Require at least one'
                helperText='On the public form, at least one checkbox in this group must be checked before submitting. Has no effect if the group has no checkboxes.'
                sx={{ width: 'fit-content' }}
              />
            )}
            <ControlledTextInput
              required={isQuestionItem}
              control={control}
              name='text'
              label={textLabel(itemCategory)}
              onBlur={onLabelBlur}
              multiline
              minRows={isDisplayItem ? 2 : undefined}
            />
            {isQuestionItem && (
              <ControlledTextInput
                control={control}
                name='helperText'
                label='Helper Text'
              />
            )}
            {isQuestionItem && (
              <ControlledTextInput
                control={control}
                name='briefText'
                label='Brief label'
                helperText="Label to display when the item is referenced briefly, such as in an Autofill dialog box. If not specified, the item's normal label text is shown."
              />
            )}
            {!isGroupItem && (
              // Read-only text use cases:
              // use-case for questions: "housing status" instead of "what is your housing status?"
              // use-case for displays: hide instructional text only relevant when performing assessment
              // use-case for groups: none, which is why its hidden
              <ControlledTextInput
                control={control}
                name='readonlyText'
                label={textLabel(itemCategory) + ' for Read-Only View'}
                helperText={`${textLabel(
                  itemCategory
                )} to display when the item is shown in read-only view. If not specified, the item's ${textLabel(
                  itemCategory
                )} is shown.`}
                // FIXME doesnt correctly support multi-line display text. Newlines need to be inserted.
                multiline={isDisplayItem}
                minRows={isDisplayItem ? 2 : undefined}
              />
            )}
            {isQuestionItem && isSizeEditable && (
              <ControlledSelect
                name='size'
                control={control}
                label='Input Size'
                placeholder='Select input size'
                options={inputSizePickList}
              />
            )}
            {!lockSystemFieldControls &&
              ([
                ItemType.Choice,
                ItemType.OpenChoice,
                ItemType.File,
                ItemType.Image,
              ].includes(itemTypeValue) ||
                (itemTypeValue === ItemType.Object &&
                  itemComponentValue === Component.Address)) && (
                <ControlledCheckbox
                  name='repeats'
                  label='Allow multiple responses'
                  control={control}
                  disabled={disableRepeats}
                  helperText={repeatsHelperText}
                />
              )}
          </Section>
          {
            // Disable changing choices for system fields
            !lockSystemFieldControls &&
              [ItemType.Choice, ItemType.OpenChoice].includes(
                itemTypeValue
              ) && (
                <Section title='Choices'>
                  <ManagePickListOptions
                    control={control}
                    setValue={setValue}
                  />
                </Section>
              )
          }
          {
            // Disable changing visibility for system fields
            !lockSystemFieldControls && (
              <Section title='Visibility'>
                {isAssessment && (
                  <ControlledSelect
                    name='dataCollectedAbout'
                    control={control}
                    label='Client Applicability'
                    placeholder='Select client applicability'
                    options={dataCollectedAboutPickList}
                    helperText='Select the client(s) to which this item applies. If left blank, the item will be shown for all clients.'
                  />
                )}
                <ControlledCheckbox
                  name='hidden'
                  control={control}
                  label='Always hide this item'
                  sx={{ width: 'fit-content' }}
                />
                {!hiddenValue && (
                  <>
                    <ManageEnableWhen
                      control={control}
                      itemMap={itemMap}
                      setValue={setValue}
                    />
                    {hasEnableWhen && !(itemTypeValue === ItemType.Group) && (
                      <ControlledSelect
                        name='disabledDisplay'
                        control={control}
                        label='Disabled Display'
                        placeholder='Select disabled display'
                        options={disabledDisplayPickList}
                        helperText={
                          <>
                            <b>Hidden</b>: When this item is disabled, it will
                            be completely hidden from view.
                            <br />
                            {/* TODO: Protected is only used in a few instances (Disability and some others). Should we hide it from the UI (or hide DIsabledDisplay altogether) since it's an advanced feature? */}
                            <b>Protected</b>: When this item is disabled, it
                            will still appear but not be interactable.
                            <br />
                            <b>Protected with Value</b>: When this item is
                            disabled, it will still appear and its value will be
                            visible but not interactible. Its value will be
                            submitted.
                          </>
                        }
                      />
                    )}
                  </>
                )}
              </Section>
            )
          }
          <RootPermissionsFilter permissions='canAdministrateConfig'>
            <Section
              title='Initial Value'
              hidden={!isQuestionItem} //schema allows initial values for display items too, but we should  get rid of that. not showing it in the ui. we can manage in json
            >
              <InitialValue control={control} itemType={itemTypeValue} />
            </Section>
          </RootPermissionsFilter>
          <Section
            title='Min/Max Bounds'
            hidden={
              // bounds are supported by numbers and dates only
              !BOUNDABLE_ITEM_TYPES.includes(itemTypeValue)
            }
          >
            <ValueBounds control={control} itemMap={itemMap} />
          </Section>
          <RootPermissionsFilter permissions='canAdministrateConfig'>
            <Section
              title='Autofill'
              hidden={!isQuestionItem || !determineAutofillField(itemTypeValue)}
            >
              <AutofillProperties
                control={control}
                itemMap={itemMap}
                itemType={itemTypeValue}
                setValue={setValue}
              />
            </Section>
          </RootPermissionsFilter>
          <Section title='Advanced Properties' noDivider>
            {componentOverridePicklist.length > 0 && (
              <ControlledSelect
                name='component'
                control={control}
                label='Component Override'
                placeholder='Select component'
                options={componentOverridePicklist}
              />
            )}
            {isNewItem ? (
              <ControlledTextInput
                control={control}
                name='linkId'
                helperText='Unique ID for this form item. Must start with a letter and contain only letters, numbers, and underscores.'
                label='Question ID'
                disabled={!isNewItem}
                required
                rules={{
                  pattern: {
                    value: /^[a-zA-Z_$][a-zA-Z0-9_$]*$/,
                    message:
                      'Must start with a letter and contain only letters, numbers, and underscores.',
                  },
                }}
              />
            ) : (
              <CommonLabeledTextBlock title='Question ID'>
                {initialItem.linkId}
              </CommonLabeledTextBlock>
            )}
            {!isNewItem &&
              (initialItem.mapping?.customFieldKey ||
                initialItem.mapping?.fieldName) && (
                <CommonLabeledTextBlock
                  title={
                    <Stack direction='row' gap={1} alignItems='center'>
                      Field Key
                      {initialItem.mapping?.fieldName && <SystemFieldChip />}
                    </Stack>
                  }
                >
                  {initialItem.mapping?.customFieldKey ||
                    initialItem.mapping?.fieldName}
                </CommonLabeledTextBlock>
              )}
            <RootPermissionsFilter permissions='canAdministrateConfig'>
              <ControlledMultiSelect
                name='editorUserIds'
                control={control}
                label='Editor Users'
                helperText='Select the users who are allowed to edit this item. If blank, the item will be editable by all users.'
                placeholder='Select users'
                options={userOptions || []}
                loading={usersLoading}
              />
            </RootPermissionsFilter>
          </Section>
        </Box>
        <SaveSlide in={isDirty} direction='up' loading={saveLoading}>
          <Stack direction='row' gap={2}>
            <Button color='grayscale' onClick={onDiscard}>
              Cancel
            </Button>
            <LoadingButton
              type='submit'
              variant='contained'
              loading={saveLoading}
              disabled={!isDirty}
            >
              Save
            </LoadingButton>
          </Stack>
        </SaveSlide>
      </form>
    </>
  );
};

export default FormItemEditor;
