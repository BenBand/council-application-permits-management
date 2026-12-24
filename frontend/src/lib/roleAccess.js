/**
 * Role-based access control for PACE council permits system.
 * Roles: applicant, clerk, planner, director
 */

export const ROUTE_ROLES = {
  '/': null,
  '/dashboard': null,
  '/applications': null,
  '/applications/new': ['applicant', 'clerk', 'planner', 'director'],
  '/applications/:id': null,
  '/clerk/inbox': ['clerk', 'director'],
  '/clerk/checklist/:id': ['clerk', 'director'],
  '/clerk/receipt/:id': ['clerk', 'director'],
  '/planner/review/:id': ['planner', 'director'],
  '/planner/inspection/:id': ['planner', 'director'],
  '/director/decision/:id': ['director'],
  '/director/dashboard': ['director'],
  '/director/reassign/:id': ['director'],
  '/sites': ['applicant', 'clerk', 'planner', 'director'],
  '/sites/new': ['applicant', 'clerk', 'planner', 'director'],
  '/inspections': ['applicant', 'clerk', 'planner', 'director'],
  '/inspections/new': ['applicant', 'clerk', 'planner', 'director'],
  '/stages': ['applicant', 'clerk', 'planner', 'director'],
  '/stages/new': ['applicant', 'clerk', 'planner', 'director'],
  '/case-notes': ['applicant', 'clerk', 'planner', 'director'],
  '/committees': ['applicant', 'clerk', 'planner', 'director'],
  '/fee-schedules': ['applicant', 'clerk', 'planner', 'director'],
  '/fee-schedules/new': ['applicant', 'clerk', 'planner', 'director'],
  '/documents': ['applicant', 'clerk', 'planner', 'director'],
  '/documents/new': ['applicant', 'clerk', 'planner', 'director'],
  '/permits': null,
  '/payments': ['applicant', 'clerk', 'director'],
  '/search': null,
  '/audit-logs': ['director'],
};

export const canAccess = (role, path) => {
  // Handle parameterized routes
  const exact = ROUTE_ROLES[path];
  if (exact !== undefined) {
    if (exact === null) return true;
    return Array.isArray(exact) && exact.includes(role);
  }
  // Check parameterized routes
  for (const [pattern, allowed] of Object.entries(ROUTE_ROLES)) {
    const regex = new RegExp('^' + pattern.replace(/:[^/]+/g, '[^/]+') + '$');
    if (regex.test(path)) {
      if (allowed === null) return true;
      return Array.isArray(allowed) && allowed.includes(role);
    }
  }
  return false;
};

export const ROLE_LABELS = {
  applicant: 'Applicant',
  clerk: 'Clerk',
  planner: 'Planner',
  director: 'Director',
};

export const ROLE_DUTIES = {
  applicant: 'Submit applications, upload documents, track status and download approved permits.',
  clerk: 'Receive applications, check documents are complete, register and forward them.',
  planner: 'Review applications and suggest approval or rejection.',
  director: 'Final approver and signatory. Signs permits digitally.',
};

export const ROLE_DASHBOARD_PATH = {
  applicant: '/dashboard',
  clerk: '/clerk/inbox',
  planner: '/dashboard',
  director: '/director/dashboard',
};
