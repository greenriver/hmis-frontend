import { evictUnitsQuery } from '@/modules/units/util';
import { cache } from '@/providers/apolloClient';

// Cached records whose data can change when a closed project's open
// enrollments are bulk-exited. Exiting sets exit dates on enrollments and
// households, and releases any unit assigned to an exited enrollment.
const EVICTED_TYPENAMES = ['Enrollment', 'Household', 'Unit', 'UnitGroup'];

const PROJECT_FIELDS = ['enrollments', 'households'];

/**
 * Clear cached data that may still show enrollments as open after
 * the ExitClosedProjectEnrollments mutation.
 *
 * The mutation doesn't return which enrollments or clients it exited, so this
 * clears every cached record of the affected types and every client's
 * enrollments list. Anything on screen refetches now; the rest refetches the
 * next time it is viewed.
 */
export const evictAfterClosedProjectExit = (projectId: string) => {
  const projectCacheId = `Project:${projectId}`;
  PROJECT_FIELDS.forEach((fieldName) =>
    cache.evict({ id: projectCacheId, fieldName })
  );
  // Units released by the exit: the project's unit lists and the
  // available-units pick list.
  evictUnitsQuery(projectId);

  Object.keys(cache.extract()).forEach((cacheId) => {
    const typename = cacheId.split(':')[0];
    if (EVICTED_TYPENAMES.includes(typename)) {
      cache.evict({ id: cacheId });
    } else if (typename === 'Client') {
      cache.evict({ id: cacheId, fieldName: 'enrollments' });
    }
  });

  cache.gc();
};
