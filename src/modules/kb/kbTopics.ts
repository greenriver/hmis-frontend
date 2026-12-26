import {
  ClientDashboardRoutes,
  EnrollmentDashboardRoutes,
  ProjectDashboardRoutes,
  Routes,
} from '@/routes/routes';

/**
 * Help topics for each page, keyed by route template, most specific topic first.
 *
 * Topics are declared by the knowledge base entries in hmis-warehouse (`kb/`). A topic that no entry
 * declares shows no suggestions and raises no error, so check the spelling against those files.
 */
export const KB_TOPICS_BY_ROUTE: Record<string, string[]> = {
  // Clients
  [Routes.CLIENT_SEARCH]: ['finding-clients'],
  [Routes.CLIENT_SEARCH_ADVANCED]: ['finding-clients'],
  [Routes.CREATE_CLIENT]: ['client-details'],
  [ClientDashboardRoutes.EDIT]: ['client-details'],
  [ClientDashboardRoutes.PROFILE]: ['client-details', 'client-alerts'],
  [ClientDashboardRoutes.FILES]: ['client-files'],
  [ClientDashboardRoutes.NEW_FILE]: ['client-files'],
  [ClientDashboardRoutes.EDIT_FILE]: ['client-files'],
  [ClientDashboardRoutes.ASSESSMENTS]: ['hud-assessments'],
  [ClientDashboardRoutes.SERVICES]: ['recording-services'],
  [ClientDashboardRoutes.CASE_NOTES]: ['case-notes'],
  [ClientDashboardRoutes.AUDIT_HISTORY]: ['audit-history'],

  // Enrollments
  [EnrollmentDashboardRoutes.ENROLLMENT_OVERVIEW]: ['enrollment-details'],
  [EnrollmentDashboardRoutes.HOUSEHOLD]: ['household-members', 'exits'],
  [EnrollmentDashboardRoutes.EDIT_HOUSEHOLD]: ['household-members', 'exits'],
  [EnrollmentDashboardRoutes.ASSESSMENTS]: ['hud-assessments'],
  [EnrollmentDashboardRoutes.INTAKE]: ['hud-assessments'],
  [EnrollmentDashboardRoutes.VIEW_ASSESSMENT]: ['hud-assessments'],
  [EnrollmentDashboardRoutes.NEW_ASSESSMENT]: ['hud-assessments'],
  [EnrollmentDashboardRoutes.EXIT]: ['exits', 'hud-assessments'],
  [EnrollmentDashboardRoutes.SERVICES]: ['recording-services'],
  [EnrollmentDashboardRoutes.CURRENT_LIVING_SITUATIONS]: [
    'current-living-situations',
  ],
  [EnrollmentDashboardRoutes.CUSTOM_CASE_NOTES]: ['case-notes'],
  [EnrollmentDashboardRoutes.AUDIT_HISTORY]: ['audit-history'],

  // Projects
  [ProjectDashboardRoutes.PROJECT_ENROLLMENTS]: ['enrolling-clients'],
  [ProjectDashboardRoutes.PROJECT_ENROLLMENTS_CLIENTS]: ['enrolling-clients'],
  [ProjectDashboardRoutes.PROJECT_ENROLLMENTS_HOUSEHOLDS]: [
    'enrolling-clients',
  ],
  [ProjectDashboardRoutes.PROJECT_ASSESSMENTS]: ['hud-assessments'],
  [ProjectDashboardRoutes.PROJECT_SERVICES]: ['recording-services'],
  [ProjectDashboardRoutes.PROJECT_CURRENT_LIVING_SITUATIONS]: [
    'current-living-situations',
  ],
  [ProjectDashboardRoutes.BULK_ASSIGN_SERVICE]: ['recording-services'],
  [ProjectDashboardRoutes.BULK_BED_NIGHTS]: ['recording-services'],
  [ProjectDashboardRoutes.ADD_HOUSEHOLD]: ['enrolling-clients'],
  [ProjectDashboardRoutes.BULK_BED_NIGHTS_NEW_HOUSEHOLD]: ['enrolling-clients'],
  [ProjectDashboardRoutes.BULK_SERVICE_NEW_HOUSEHOLD]: ['enrolling-clients'],
};

const NO_TOPICS: string[] = [];

/**
 * @param route the route template of the page, as returned by `useCurrentPath`
 */
export const kbTopicsForRoute = (route: string | undefined): string[] => {
  if (!route) return NO_TOPICS;
  return KB_TOPICS_BY_ROUTE[route] ?? NO_TOPICS;
};
