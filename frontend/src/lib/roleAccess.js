/**
 * Role-based access control for PACE council permits system.
 *
 * Roles: clerk, planner, surveyor, inspector, committee_secretary, director, auditor
 *
 * null = all authenticated roles may access.
 */

export const ROUTE_ROLES = {
  '/': null,
  '/applicants': null,
  '/applicants/new': ['clerk', 'director'],
  '/sites': null,
  '/sites/new': ['surveyor', 'director'],
  '/inspections': ['inspector', 'surveyor', 'director', 'auditor'],
  '/inspections/new': ['inspector', 'surveyor', 'director'],
  '/stages': ['planner', 'director', 'auditor'],
  '/stages/new': ['planner', 'director'],
  '/case-notes': ['committee_secretary', 'planner', 'director', 'auditor'],
  '/committees': ['committee_secretary', 'director', 'auditor'],
  '/fee-schedules': null,
  '/fee-schedules/new': ['director'],
  '/documents': null,
  '/documents/new': ['clerk', 'director'],
  '/applications': null,
  '/applications/new': ['clerk', 'director'],
  '/permits': null,
  '/payments': null,
  '/search': null,
};

export const canAccess = (role, path) => {
  const allowed = ROUTE_ROLES[path];
  if (allowed === null) return true;
  return Array.isArray(allowed) && allowed.includes(role);
};

export const ROLE_LABELS = {
  clerk: 'Clerk',
  planner: 'Planner',
  surveyor: 'Surveyor',
  inspector: 'Inspector',
  committee_secretary: 'Committee Secretary',
  director: 'Director',
  auditor: 'Auditor',
};

export const ROLE_DUTIES = {
  clerk: 'Intake: create applicants, applications, permits and documents.',
  planner: 'Review: manage applications, stages and review decisions.',
  surveyor: 'Sites & boundaries: create sites, record GPS and survey data.',
  inspector: 'Compliance: carry out and update site inspections.',
  committee_secretary: 'Council committees: schedule meetings, agendas and minutes.',
  director: 'Oversight: full access to all records and final approvals.',
  auditor: 'Compliance: read-only access to all records and audit logs.',
};
