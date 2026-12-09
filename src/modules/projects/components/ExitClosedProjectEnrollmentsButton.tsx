import { Alert, Button, Stack, Typography } from '@mui/material';
import pluralize from 'pluralize';
import { useState } from 'react';

import ConfirmationDialog from '@/components/elements/ConfirmationDialog';
import {
  emptyErrorState,
  ErrorState,
  partitionValidations,
} from '@/modules/errors/util';
import { parseAndFormatDate } from '@/modules/hmis/hmisUtil';
import { evictAfterClosedProjectExit } from '@/modules/projects/closedProjectExitCache';
import {
  ExitClosedProjectEnrollmentsMutation,
  ProjectAllFieldsFragment,
  useExitClosedProjectEnrollmentsMutation,
} from '@/types/gqlTypes';

type ExitResult = NonNullable<
  ExitClosedProjectEnrollmentsMutation['exitClosedProjectEnrollments']
>;

const ExitClosedProjectEnrollmentsButton = ({
  project,
}: {
  project: ProjectAllFieldsFragment;
}) => {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<ExitResult>();
  const [errorState, setErrorState] = useState<ErrorState>(emptyErrorState);

  const [exitEnrollments, { loading }] =
    useExitClosedProjectEnrollmentsMutation({
      variables: { projectId: project.id },
      onCompleted: (data) => {
        const payload = data.exitClosedProjectEnrollments;
        if (!payload) return;
        // Clear the cache even on errors: another run on this project (for
        // example one whose request timed out) may still be exiting households.
        evictAfterClosedProjectExit(project.id);
        if (payload.errors.length > 0) {
          setErrorState(partitionValidations(payload.errors));
          return;
        }
        setResult(payload);
      },
      onError: (apolloError) => {
        // Each household is exited in its own transaction, so a failed or
        // timed-out run can leave some households already exited.
        evictAfterClosedProjectExit(project.id);
        setErrorState({ ...emptyErrorState, apolloError });
      },
    });

  const handleClose = () => {
    setOpen(false);
    setResult(undefined);
    setErrorState(emptyErrorState);
  };

  const endDate = parseAndFormatDate(project.operatingEndDate);
  const skipped = result?.skippedHouseholds || [];

  return (
    <>
      <Button
        size='small'
        variant='outlined'
        color='inherit'
        onClick={() => setOpen(true)}
      >
        Exit Open Enrollments
      </Button>
      <ConfirmationDialog
        id='exitClosedProjectEnrollmentsDialog'
        open={open}
        title='Exit Open Enrollments'
        confirmText={result ? 'Close' : 'Exit Enrollments'}
        onConfirm={result ? handleClose : () => exitEnrollments()}
        // Don't allow closing while the exit is running: the result (including
        // skipped households) arrives after, and would be lost or shown stale.
        onCancel={loading ? undefined : handleClose}
        hideCancelButton={!!result || loading}
        loading={loading}
        errorState={errorState}
      >
        {result ? (
          <Stack gap={2}>
            <Alert severity='success'>
              Exited {result.exitedEnrollmentCount}{' '}
              {pluralize('enrollment', result.exitedEnrollmentCount || 0)} in{' '}
              {result.exitedHouseholdCount}{' '}
              {pluralize('household', result.exitedHouseholdCount || 0)}.
            </Alert>
            {skipped.length > 0 && (
              <Alert severity='warning'>
                <Typography variant='body2' sx={{ mb: 1 }}>
                  {skipped.length} {pluralize('household', skipped.length)}{' '}
                  {skipped.length === 1 ? 'was' : 'were'} left open:
                </Typography>
                <Stack component='ul' gap={0.5} sx={{ m: 0, pl: 2 }}>
                  {skipped.map((household) => (
                    <Typography
                      component='li'
                      variant='body2'
                      // An enrollment with no Household ID is reported on its own, by enrollment ID
                      key={household.householdId || household.enrollmentId}
                    >
                      {household.householdId
                        ? `Household ${household.shortHouseholdId}`
                        : `Enrollment ${household.enrollmentId}`}
                      : {household.reason}
                    </Typography>
                  ))}
                </Stack>
              </Alert>
            )}
          </Stack>
        ) : (
          <Stack gap={2}>
            {errorState.apolloError && (
              <Alert severity='warning'>
                Some households may have been exited before the error. It is
                safe to run the exit again: households that were already exited
                are not affected.
              </Alert>
            )}
            <Typography>
              Every open household in <b>{project.projectName}</b> will be
              exited on the project end date, <b>{endDate}</b>, with the
              destination "No exit interview completed".
            </Typography>
            <Typography>
              Households are left open if a member has an incomplete enrollment,
              entered after the end date, entered on the end date in a project
              that doesn't allow same-day exits, or has an active Coordinated
              Entry referral. They will be listed after the exit.
            </Typography>
          </Stack>
        )}
      </ConfirmationDialog>
    </>
  );
};

export default ExitClosedProjectEnrollmentsButton;
