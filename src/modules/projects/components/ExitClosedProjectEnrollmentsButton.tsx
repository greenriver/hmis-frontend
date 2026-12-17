import { Alert, Button, Stack, Typography } from '@mui/material';
import pluralize from 'pluralize';
import { useState } from 'react';

import ConfirmationDialog from '@/components/elements/ConfirmationDialog';
import RouterLink from '@/components/elements/RouterLink';
import {
  emptyErrorState,
  ErrorState,
  partitionValidations,
} from '@/modules/errors/util';
import { parseAndFormatDate } from '@/modules/hmis/hmisUtil';
import { evictAfterClosedProjectExit } from '@/modules/projects/closedProjectExitCache';
import { EnrollmentDashboardRoutes } from '@/routes/routes';
import {
  ExitClosedProjectEnrollmentsMutation,
  ProjectAllFieldsFragment,
  useExitClosedProjectEnrollmentsMutation,
} from '@/types/gqlTypes';
import { generateSafePath } from '@/utils/pathEncoding';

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
  const skipped = result?.skippedEnrollments || [];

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
                  {skipped.length} {pluralize('enrollment', skipped.length)}{' '}
                  {skipped.length === 1 ? 'was' : 'were'} left open:
                </Typography>
                <Stack component='ul' gap={0.5} sx={{ m: 0, pl: 2 }}>
                  {skipped.map(({ enrollmentId, clientId, reason }) => (
                    <Typography
                      component='li'
                      variant='body2'
                      key={enrollmentId}
                    >
                      {clientId ? (
                        <RouterLink
                          to={generateSafePath(
                            EnrollmentDashboardRoutes.ENROLLMENT_OVERVIEW,
                            { clientId, enrollmentId }
                          )}
                          openInNew
                        >
                          Enrollment {enrollmentId}
                        </RouterLink>
                      ) : (
                        `Enrollment ${enrollmentId}`
                      )}
                      : {reason}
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
              Open enrollments in <b>{project.projectName}</b> will be exited on
              the Operating End Date, <b>{endDate}</b>, with the destination "No
              exit interview completed".
            </Typography>
            <div>
              <Typography>
                Enrollments will remain open if the enrollment, or another
                enrollment in its household:
              </Typography>
              <Typography component='ul' sx={{ my: 0.5, pl: 3 }}>
                <li>Is incomplete</li>
                <li>Has an entry date after the project Operating End Date</li>
                <li>
                  Has an entry date on the end date, in a project that doesn't
                  allow same-day exits
                </li>
                <li>Has an active Coordinated Entry referral</li>
              </Typography>
            </div>
          </Stack>
        )}
      </ConfirmationDialog>
    </>
  );
};

export default ExitClosedProjectEnrollmentsButton;
