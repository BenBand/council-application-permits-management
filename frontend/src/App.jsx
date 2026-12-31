import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Routes, Route, Navigate, Link, useNavigate, useParams } from 'react-router-dom';
import { Shell } from './components/Shell';
import { Icon } from './components/ui';
import ZambianSiteMap, { ZAMBIA_PROVINCES, ZAMBIA_LOCATIONS } from './components/zambian-site-map';
import {
  EmptyState, LoadingState, ErrorState, OfflineBanner, ProgressBar,
  NoSearchResults, PermissionDenied, SessionExpired, FormField, FormErrorBanner, SuccessState,
} from './components/ux';
import { API } from './api';
import { useOnlineStatus, useNetworkStatus } from './hooks/useNetworkStatus';
import { canAccess, ROLE_LABELS, ROLE_DUTIES, ROLE_DASHBOARD_PATH } from './lib/roleAccess';

const SessionContext = createContext(null);

export const useSession = () => {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used within a SessionProvider');
  return ctx;
};

const RouteGuard = ({ allowedRoles, children }) => {
  const { user } = useSession();
  if (!user) return null;
  if (!allowedRoles || allowedRoles === null || canAccess(user.role, window.location.pathname)) {
    return children;
  }
  return (
    <PermissionDenied
      required={allowedRoles.join(' or ')}
      current={user.role}
      backLabel="Back to dashboard"
      backHref={ROLE_DASHBOARD_PATH[user.role] || '/'}
    />
  );
};

const App = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);
  const navigate = useNavigate();
  const { isOnline } = useOnlineStatus();
  const { isSlow } = useNetworkStatus();

  const [offlineBanner, setOfflineBanner] = useState(null);
  const [progressPercent, setProgressPercent] = useState(0);

  useEffect(() => {
    const raw = localStorage.getItem('token');
    if (raw) {
      try {
        const payload = JSON.parse(atob(raw.split('.')[1]));
        const now = Date.now() / 1000;
        if (payload.exp && payload.exp < now) {
          setSessionExpired(true); setLoading(false); return;
        }
        setUser({ id: payload.id, email: payload.email, role: payload.role });
      } catch { localStorage.removeItem('token'); }
    }
    setLoading(false);
  }, []);

  const dismissOffline = useCallback(() => setOfflineBanner(null), []);
  const reconnect = useCallback(() => { setOfflineBanner({ type: 'reconnecting' }); window.location.reload(); }, []);

  useEffect(() => {
    if (!isOnline && !offlineBanner) setOfflineBanner({ type: 'offline' });
    else if (isOnline && offlineBanner && offlineBanner.type === 'offline') setOfflineBanner(null);
  }, [isOnline, offlineBanner]);

  useEffect(() => {
    let current = 0, timer;
    if (isSlow) { timer = setInterval(() => { current = Math.min(current + 4, 85); setProgressPercent(current); }, 250); }
    return () => clearInterval(timer);
  }, [isSlow]);

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null); setSessionExpired(false);
    navigate('/login', { replace: true });
  };

  if (loading) {
    return <div className="app-splash"><span className="brand-mark large"><Icon name="shield" size={28} /></span><span className="spinner" /></div>;
  }
  if (sessionExpired) {
    return (
      <SessionContext.Provider value={{ user, setUser, sessionExpired, setSessionExpired, unsavedWork: null, setUnsavedWork: () => {}, logout }}>
        <div className="page-content" style={{ paddingTop: '14vh' }}>
          <SessionExpired unsavedData={false} onSaveAndExit={() => { setSessionExpired(false); navigate('/login', { replace: true }); }} onDiscardAndExit={() => { setSessionExpired(false); navigate('/login', { replace: true }); }} />
        </div>
      </SessionContext.Provider>
    );
  }
  const sessionValue = { user, setUser, sessionExpired, setSessionExpired, unsavedWork: null, setUnsavedWork: () => {}, logout };

  if (!user) {
    return (
      <SessionContext.Provider value={sessionValue}>
        {!isOnline && <OfflineBanner onDismiss={dismissOffline} onReconnect={reconnect} />}
        {isSlow && (
          <div className="progress-container" style={{ position: 'fixed', top: 'var(--topbar-height)', left: 0, right: 0, zIndex: 1065, marginTop: 0 }}>
            <div className="progress-track"><div className="progress-fill" style={{ width: `${progressPercent}%` }} /></div>
          </div>
        )}
        <Routes>
          <Route path="/login" element={<AuthPage mode="login" setUser={setUser} />} />
          <Route path="/register" element={<AuthPage mode="register" setUser={setUser} />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </SessionContext.Provider>
    );
  }

  return (
    <SessionContext.Provider value={sessionValue}>
      {!isOnline && <OfflineBanner onDismiss={dismissOffline} onReconnect={reconnect} />}
      {isSlow && (
        <div className="progress-container" style={{ position: 'fixed', top: 'var(--topbar-height)', left: 0, right: 0, zIndex: 1065, marginTop: 0 }}>
          <div className="progress-track"><div className="progress-fill" style={{ width: `${progressPercent}%` }} /></div>
        </div>
      )}
      <Routes>
        <Route element={<Shell user={user} onLogout={logout} />}>
          <Route path="/" element={<Navigate to={ROLE_DASHBOARD_PATH[user.role]} replace />} />
          <Route path="/dashboard" element={<DashboardPage user={user} />} />

          <Route path="/applications" element={<ApplicationsList user={user} />} />
          <Route path="/applications/new" element={<RouteGuard allowedRoles={['applicant', 'clerk', 'director', 'planner']}><ApplicationForm user={user} /></RouteGuard>} />
          <Route path="/applications/:id" element={<ApplicationDetail user={user} />} />

          {/* Clerk */}
          <Route path="/clerk/inbox" element={<RouteGuard allowedRoles={['clerk', 'director']}><ClerkInbox user={user} /></RouteGuard>} />
          <Route path="/clerk/checklist/:id" element={<RouteGuard allowedRoles={['clerk', 'director']}><ClerkChecklistPage user={user} /></RouteGuard>} />
          <Route path="/clerk/receipt/:id" element={<RouteGuard allowedRoles={['clerk', 'director']}><ClerkReceiptPage user={user} /></RouteGuard>} />

          {/* Planner */}
          <Route path="/planner/review/:id" element={<RouteGuard allowedRoles={['planner', 'director']}><PlannerReviewPage user={user} /></RouteGuard>} />
          <Route path="/planner/inspection/:id" element={<RouteGuard allowedRoles={['planner', 'director']}><PlannerInspectionPage user={user} /></RouteGuard>} />

          {/* Director */}
          <Route path="/director/decision/:id" element={<RouteGuard allowedRoles={['director']}><DirectorDecisionPage user={user} /></RouteGuard>} />
          <Route path="/director/dashboard" element={<RouteGuard allowedRoles={['director']}><DirectorDashboard user={user} /></RouteGuard>} />
          <Route path="/director/reassign/:id" element={<RouteGuard allowedRoles={['director']}><DirectorReassignPage user={user} /></RouteGuard>} />

          <Route path="/sites" element={<RouteGuard allowedRoles={['clerk', 'planner', 'director', 'applicant']}><SitesList user={user} /></RouteGuard>} />
          <Route path="/sites/new" element={<RouteGuard allowedRoles={['clerk', 'director', 'applicant', 'planner']}><SiteForm user={user} /></RouteGuard>} />
          <Route path="/inspections" element={<RouteGuard allowedRoles={['clerk', 'planner', 'director', 'applicant']}><InspectionsList user={user} /></RouteGuard>} />
          <Route path="/inspections/new" element={<RouteGuard allowedRoles={['clerk', 'planner', 'director', 'applicant']}><InspectionForm user={user} /></RouteGuard>} />
          <Route path="/stages" element={<RouteGuard allowedRoles={['clerk', 'planner', 'director']}><StagesList user={user} /></RouteGuard>} />
          <Route path="/stages/new" element={<RouteGuard allowedRoles={['clerk', 'planner', 'director']}><StageForm user={user} /></RouteGuard>} />
          <Route path="/case-notes" element={<RouteGuard allowedRoles={['clerk', 'planner', 'director']}><CaseNotesList user={user} /></RouteGuard>} />
          <Route path="/committees" element={<RouteGuard allowedRoles={['clerk', 'director']}><CommitteesList user={user} /></RouteGuard>} />
          <Route path="/fee-schedules" element={<FeeSchedulesList user={user} />} />
          <Route path="/fee-schedules/new" element={<RouteGuard allowedRoles={['director']}><FeeScheduleForm user={user} /></RouteGuard>} />
          <Route path="/documents" element={<DocumentsList user={user} />} />
          <Route path="/documents/new" element={<DocumentForm user={user} />} />
          <Route path="/permits" element={<PermitsPage user={user} />} />
          <Route path="/permits/number/:permitNumber" element={<PermitDetail user={user} />} />
          <Route path="/payments" element={<PaymentsPage user={user} />} />
          <Route path="/search" element={<SearchPage user={user} />} />
          <Route path="/profile" element={<RouteGuard><ProfilePage user={user} setUser={setUser} /></RouteGuard>} />
          <Route path="/audit-logs" element={<RouteGuard allowedRoles={['director']}><AuditLogsPage user={user} /></RouteGuard>} />

          <Route path="*" element={<Navigate to={ROLE_DASHBOARD_PATH[user.role] || '/dashboard'} replace />} />
        </Route>
      </Routes>
    </SessionContext.Provider>
  );
};

// ============================================================================
// Auth
// ============================================================================
const AuthPage = ({ mode = 'login' }) => {
  const { setUser, sessionExpired, setSessionExpired } = useSession();
  const isRegister = mode === 'register';
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', applicantType: 'individual', nrcOrPassportNumber: '', phoneNumber: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const togglePassword = () => setShowPassword(!showPassword);

  const validate = () => {
    const next = {};
    if (!isRegister) {
      if (!form.email) next.email = 'Email is required';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid email address';
      if (!form.password) next.password = 'Password is required';
    } else {
      if (!form.name) next.name = 'Full name is required';
      if (!form.applicantType) next.applicantType = 'Applicant type is required';
      if (!form.nrcOrPassportNumber) next.nrcOrPassportNumber = 'NRC / Passport number is required';
      if (!form.phoneNumber) next.phoneNumber = 'Phone number is required';
      if (!form.email) next.email = 'Email is required';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid email address';
      if (!form.password) next.password = 'Password is required';
      else if (form.password.length < 6) next.password = 'Password must be at least 6 characters';
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const valid = validate();
    if (!valid) {
      setSubmitted(true);
      return;
    }
    try {
      setLoading(true);
      const res = await fetch(`${API}/auth/${isRegister ? 'register' : 'login'}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isRegister ? {
          applicantType: form.applicantType, fullName: form.name, nrcOrPassportNumber: form.nrcOrPassportNumber,
          phoneNumber: form.phoneNumber, email: form.email, password: form.password, role: 'applicant',
        } : { email: form.email, password: form.password }),
      });
      if (res.status === 401) { setSessionExpired(true); return; }
      if (!res.ok) {
        if (res.status === 409) { setFieldErrors({ email: 'Email already registered' }); return; }
        let msg = isRegister ? 'Registration failed' : 'Login failed';
        try { msg = (await res.json()).error || msg; } catch { msg = `${msg} (${res.status})`; }
        return setError(msg);
      }
      const data = await res.json();
      localStorage.setItem('token', data.token);
      setUser({ id: data.id, email: data.email, role: data.role });
      navigate(ROLE_DASHBOARD_PATH[data.role] || '/dashboard');
     } catch { setError(`${isRegister ? 'Registration' : 'Login'} failed. Check your connection.`); } finally { setLoading(false); }
  };

  return (
    <div className="d-flex align-items-center justify-content-center min-vh-100">
      <div className="card p-4" style={{ width: '100%', maxWidth: 'min(460px, 92vw)', padding: '1.5rem 1rem' }}>
        <h3 className="text-center mb-4">{isRegister ? 'Create your account' : 'Login'}</h3>
        {error && <div className="alert alert-social alert-danger" role="alert"><Icon name="alert" size={18} /> {error}</div>}
        {submitted && <FormErrorBanner message="Please fix the fields marked below." onDismiss={() => setSubmitted(false)} />}
        <form onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <FormField label="Full name" id="reg-name" type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={fieldErrors.name} required />
              <FormField label="Applicant type" id="reg-applicant-type" as="select" value={form.applicantType} onChange={(e) => setForm({ ...form, applicantType: e.target.value })} error={fieldErrors.applicantType} required>
                <option value="individual">Individual (resident)</option>
                <option value="agent">Agent / Consultant</option>
              </FormField>
              <FormField label="NRC / Passport number" id="reg-nrc" type="text" value={form.nrcOrPassportNumber} onChange={(e) => setForm({ ...form, nrcOrPassportNumber: e.target.value })} error={fieldErrors.nrcOrPassportNumber} required />
              <FormField label="Phone number" id="reg-phone" type="text" value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} error={fieldErrors.phoneNumber} required />
            </>
          )}
          <FormField label="Email address" id="reg-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={fieldErrors.email} required />
          <div className="form-group mb-3">
            <label className="form-label">Password</label>
            <div className="input-group">
              <input className={`form-control ${fieldErrors.password ? 'form-control-error' : ''}`} type={showPassword ? 'text' : 'password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
              {fieldErrors.password && <div className="invalid-feedback d-block">{fieldErrors.password}</div>}
              <button className="btn btn-outline-secondary" type="button" onClick={togglePassword} style={{ borderLeft: 'none', borderTopLeftRadius: 0, borderBottomLeftRadius: 0, background: 'linear-gradient(135deg, var(--mauve-500), var(--mauve-700))', color: '#fff', borderColor: 'var(--mauve-700)' }}>
                <Icon name={showPassword ? 'eye-slash' : 'eye'} size={16} />
              </button>
              {isRegister && (
                <button className="btn btn-outline-secondary" type="button" onClick={() => {
                  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
                  let pwd = '';
                  for (let i = 0; i < 12; i++) pwd += chars.charAt(Math.floor(Math.random() * chars.length));
                  setForm({ ...form, password: pwd });
                }} style={{ background: 'linear-gradient(135deg, var(--mauve-500), var(--mauve-700))', color: '#fff', borderColor: 'var(--mauve-700)' }}>
                  <Icon name="key" size={16} /> Generate
                </button>
              )}
            </div>
          </div>
          <button className="btn btn-primary w-100" type="submit" disabled={loading} style={{ background: 'linear-gradient(135deg, var(--mauve-500), var(--mauve-700))', borderColor: 'var(--mauve-700)' }}>{loading ? 'Please wait…' : (isRegister ? 'Create account' : 'Log in')}</button>
        </form>
        <p className="text-center mt-3">{isRegister ? 'Already have an account?' : 'Do not have an account?'}{' '}<Link to={isRegister ? '/login' : '/register'} style={{ color: '#0d6efd' }}>{isRegister ? 'Log in' : 'Create an account'}</Link></p>
      </div>
    </div>
  );
};

// ============================================================================
// Dashboard (role-specific)
// ============================================================================
const ProfilePage = ({ user, setUser }) => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ fullName: '', nrcOrPassportNumber: '', phoneNumber: '', email: '' });

  const load = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/profile`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setProfile(data);
      setForm({ fullName: data.fullName || '', nrcOrPassportNumber: data.nrcOrPassportNumber || '', phoneNumber: data.phoneNumber || '', email: data.email || '' });
    } catch { setError('Failed to load profile'); } finally { setLoading(false); }
  };
  React.useEffect(() => { load(); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/profile`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      if (!res.ok) { const d = await res.json().catch(() => ({})); setError(d.error || 'Failed to update profile'); return; }
      const data = await res.json();
      setProfile(data);
      if (setUser) setUser({ ...user, email: data.email });
      setSuccess('Profile updated successfully.');
    } catch { setError('Failed to update profile'); } finally { setSaving(false); }
  };

  if (loading) return <LoadingState text="Loading profile…" />;

  return (
    <div className="page-content">
      <div className="page-header">
        <div><h2>My Profile</h2><p>View and update your personal details.</p></div>
      </div>
      {error && <div className="alert alert-social alert-danger" role="alert"><Icon name="alert" size={18} /> {error}</div>}
      {success && <div className="alert alert-social alert-success" role="alert"><Icon name="check" size={18} /> {success}</div>}

      <div className="card mb-4">
        <div className="card-body">
          <h5>Account Information</h5>
          <p><strong>Role:</strong> {profile?.role}</p>
          <p><strong>Applicant Type:</strong> {profile?.applicantType}</p>
          <p><strong>Status:</strong> {profile?.status}</p>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
            <h5 className="mb-0">{editing ? 'Edit Personal Details' : 'Personal Details'}</h5>
            {!editing && (
              <button type="button" className="btn btn-outline-social" onClick={() => { setEditing(true); setError(''); setSuccess(''); }}>
                <Icon name="edit" size={16} /> Edit
              </button>
            )}
          </div>
          {!editing ? (
            <div className="row g-3">
              <div className="col-md-6"><label className="form-label">Full Name</label><input className="form-control" value={form.fullName} readOnly /></div>
              <div className="col-md-6"><label className="form-label">NRC / Passport Number</label><input className="form-control" value={form.nrcOrPassportNumber} readOnly /></div>
              <div className="col-md-6"><label className="form-label">Phone Number</label><input className="form-control" value={form.phoneNumber} readOnly /></div>
              <div className="col-md-6"><label className="form-label">Email Address</label><input className="form-control" value={form.email} readOnly /></div>
            </div>
          ) : (
            <form onSubmit={handleSave}>
              <FormField label="Full Name" id="profile-name" type="text" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
              <FormField label="NRC / Passport Number" id="profile-nrc" type="text" value={form.nrcOrPassportNumber} onChange={(e) => setForm({ ...form, nrcOrPassportNumber: e.target.value })} required />
              <FormField label="Phone Number" id="profile-phone" type="text" value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} required />
              <FormField label="Email Address" id="profile-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              <div className="d-flex gap-2 mt-3">
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</button>
                <button type="button" className="btn btn-outline-social" onClick={() => {
                  setEditing(false);
                  setError(''); setSuccess('');
                  setForm({ fullName: profile?.fullName || '', nrcOrPassportNumber: profile?.nrcOrPassportNumber || '', phoneNumber: profile?.phoneNumber || '', email: profile?.email || '' });
                }}>Cancel</button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

const DashboardPage = ({ user }) => {
  const [applications, setApplications] = useState([]);
  const [permits, setPermits] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      const [aRes, pRes] = await Promise.all([
        fetch(`${API}/applications`, { headers }),
        fetch(`${API}/permits`, { headers }),
      ]);
      const allApps = await aRes.json();
      const perms = await pRes.json();
      // Filter applications based on role
      let filteredApps;
      if (user.role === 'director') {
        // Director only sees applications forwarded by planner (at committee or director_decision stage)
        filteredApps = Array.isArray(allApps) ? allApps.filter(a => a.stage === 'committee' || a.stage === 'director_decision') : [];
      } else if (user.role === 'planner') {
        // Planner sees applications at planning_review stage or assigned to them
        filteredApps = Array.isArray(allApps) ? allApps.filter(a => a.plannerId === user.id || a.stage === 'planning_review') : [];
      } else if (user.role === 'clerk') {
        // Clerk only sees applications at clerk_review stage
        filteredApps = Array.isArray(allApps) ? allApps.filter(a => a.stage === 'clerk_review') : [];
      }
      setApplications(filteredApps);
      setPermits(Array.isArray(perms) ? perms : []);
      // Compute statusCounts from filtered applications
      const statusCounts = {
        submitted: filteredApps.filter(a => a.stage === 'clerk_review').length,
        under_review: filteredApps.filter(a => a.stage === 'planning_review').length,
        site_inspection: filteredApps.filter(a => a.stage === 'site_inspection').length,
        approved: filteredApps.filter(a => a.status === 'approved').length,
        rejected: filteredApps.filter(a => a.status === 'rejected').length,
      };
      setStatusCounts(statusCounts);
    } catch { } finally { setLoading(false); }
  };
  React.useEffect(() => { load(); }, []);

  if (loading) return <LoadingState text="Loading dashboard…" />;

  if (user.role === 'clerk') {
    return <ClerkInbox user={user} />;
  }

  const isApplicant = user.role === 'applicant';

  const roleHeader = {
    applicant: { title: 'My Dashboard', desc: 'Track your applications, permits and messages.' },
    clerk: { title: 'Clerk Inbox', desc: 'Review new submissions, verify documents and forward to planners.' },
    planner: { title: 'Planning Review', desc: 'Review applications and recommend approval or rejection.' },
    director: { title: 'Director Dashboard', desc: 'Final approvals, digital signing and management reports.' },
  }[user.role];

  const statusCounts = applications.reduce((acc, a) => { acc[a.status] = (acc[a.status] || 0) + 1; return acc; }, {});

  // Applicant-specific personalized stats
  if (isApplicant) {
    const pendingApps = applications.filter(a => a.status !== 'approved' && a.status !== 'rejected');
    const approvedApps = applications.filter(a => a.status === 'approved');
    const rejectedApps = applications.filter(a => a.status === 'rejected');
    const latestApp = applications.length > 0 ? applications[0] : null;

    return (
      <div className="py-4">
        <h2>{roleHeader.title}</h2>
        <p style={{ color: 'var(--muted)', marginBottom: 18 }}>{roleHeader.desc}</p>
        <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: 22 }}><strong>{ROLE_LABELS[user.role]}:</strong> {ROLE_DUTIES[user.role]}</p>

        <div className="stat-grid">
          <div className="stat-card tone-mauve"><div className="stat-icon"><Icon name="applications" size={22} /></div><div className="stat-body"><span>My Applications</span><strong>{applications.length}</strong></div></div>
          <div className="stat-card tone-neutral"><div className="stat-icon"><Icon name="notes" size={22} /></div><div className="stat-body"><span>Pending Review</span><strong>{pendingApps.length}</strong></div></div>
          <div className="stat-card tone-pink"><div className="stat-icon"><Icon name="check" size={22} /></div><div className="stat-body"><span>Approved</span><strong>{approvedApps.length}</strong></div></div>
          <div className="stat-card tone-neutral"><div className="stat-icon"><Icon name="alert" size={22} /></div><div className="stat-body"><span>Rejected</span><strong>{rejectedApps.length}</strong></div></div>
          <div className="stat-card tone-pink"><div className="stat-icon"><Icon name="permits" size={22} /></div><div className="stat-body"><span>Permits Issued</span><strong>{permits.length}</strong></div></div>
        </div>

        {latestApp && (
          <div className="card mb-4">
            <div className="card-body">
              <h5>Latest Application Status</h5>
              <p><strong>Reference:</strong> {latestApp.referenceNumber}</p>
              <p><strong>Type:</strong> {latestApp.permitType}</p>
              <p><strong>Status:</strong> <span className={`badge ${latestApp.status === 'approved' ? 'bg-success' : latestApp.status === 'rejected' ? 'bg-danger' : 'bg-secondary'}`}>{latestApp.status.replace(/_/g, ' ')}</span></p>
              <p><strong>Stage:</strong> {latestApp.stage?.replace(/_/g, ' ')}</p>
              <p><strong>Payment:</strong> {latestApp.isPaid ? 'Paid' : 'Pending'}</p>
              {latestApp.status === 'approved' && permits.length > 0 && (
                <Link to="/permits" className="btn btn-primary btn-sm mt-2"><Icon name="download" size={16} /> Download Permit</Link>
              )}
            </div>
          </div>
        )}

        <div className="card mb-4">
          <div className="card-header"><strong>My Applications</strong></div>
          <div className="card-body p-0">
            <table className="table table-sm mb-0">
              <thead><tr><th>Reference</th><th>Type</th><th>Status</th><th>Stage</th><th>Paid</th><th className="actions-col">Action</th></tr></thead>
              <tbody>
                {applications.length === 0 && <tr><td colSpan="6" className="table-empty">No applications yet. <Link to="/applications/new">Submit your first application</Link></td></tr>}
                {applications.slice(0, 8).map((app) => (
                  <tr key={app.id}><td>{app.referenceNumber}</td><td>{app.permitType}</td>
                    <td><span className={`badge ${app.status === 'approved' ? 'bg-success' : app.status === 'rejected' ? 'bg-danger' : 'bg-secondary'}`}>{app.status.replace(/_/g, ' ')}</span></td>
                    <td>{app.stage?.replace(/_/g, ' ')}</td><td><span className="badge bg-info">{app.isPaid ? 'Paid' : 'Pending'}</span></td>
<td className="actions-col"><Link className="btn btn-sm btn-primary" to={`/applications/${app.id}`}>View</Link></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <h5>Quick Actions</h5>
            <div className="d-flex gap-2 mt-2">
              <Link to="/applications/new" className="btn btn-primary"><Icon name="plus" size={18} /> New Application</Link>
              <Link to="/permits" className="btn btn-outline-social"><Icon name="permits" size={18} /> My Permits</Link>
              <Link to="/profile" className="btn btn-outline-social"><Icon name="applications" size={18} /> My Profile</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Staff dashboard (clerk, planner, director)
  return (
    <div className="py-4">
      <h2>{roleHeader.title}</h2>
      <p style={{ color: 'var(--muted)', marginBottom: 18 }}>{roleHeader.desc}</p>
      <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: 22 }}><strong>{ROLE_LABELS[user.role]}:</strong> {ROLE_DUTIES[user.role]}</p>

      <div className="stat-grid">
        <div className="stat-card tone-mauve"><div className="stat-icon"><Icon name="applications" size={22} /></div><div className="stat-body"><span>Total Applications</span><strong>{applications.length}</strong></div></div>
        <div className="stat-card tone-pink"><div className="stat-icon"><Icon name="permits" size={22} /></div><div className="stat-body"><span>Permits</span><strong>{permits.length}</strong></div></div>
        <div className="stat-card tone-neutral"><div className="stat-icon"><Icon name="notes" size={22} /></div><div className="stat-body"><span>Submitted</span><strong>{statusCounts.submitted || 0}</strong></div></div>
        <div className="stat-card tone-mauve"><div className="stat-icon"><Icon name="notes" size={22} /></div><div className="stat-body"><span>Under Review</span><strong>{statusCounts.under_review || 0}</strong></div></div>
        <div className="stat-card tone-neutral"><div className="stat-icon"><Icon name="inspections" size={22} /></div><div className="stat-body"><span>Site Inspection</span><strong>{statusCounts.site_inspection || 0}</strong></div></div>
        <div className="stat-card tone-pink"><div className="stat-icon"><Icon name="notes" size={22} /></div><div className="stat-body"><span>Approved</span><strong>{statusCounts.approved || 0}</strong></div></div>
        <div className="stat-card tone-neutral"><div className="stat-icon"><Icon name="alert" size={22} /></div><div className="stat-body"><span>Rejected</span><strong>{statusCounts.rejected || 0}</strong></div></div>
      </div>

      <div className="card mb-4">
        <div className="card-header"><strong>Recent Applications</strong></div>
        <div className="card-body p-0">
          <table className="table table-sm mb-0">
            <thead><tr><th>Reference</th><th>Type</th><th>Status</th><th>Stage</th><th>Paid</th><th className="actions-col">Action</th></tr></thead>
            <tbody>
              {applications.length === 0 && <tr><td colSpan="6" className="table-empty">No applications yet.</td></tr>}
              {applications.slice(0, 8).map((app) => (
                <tr key={app.id}><td>{app.referenceNumber}</td><td>{app.permitType}</td>
                  <td><span className={`badge ${app.status === 'approved' ? 'bg-success' : app.status === 'rejected' ? 'bg-danger' : 'bg-secondary'}`}>{app.status.replace(/_/g, ' ')}</span></td>
                  <td>{app.stage}</td><td><span className="badge bg-info">{app.isPaid ? 'Paid' : 'Pending'}</span></td>
                  <td className="actions-col"><Link className="btn btn-sm btn-outline-social" to={`/applications/${app.id}`}>View</Link></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Applications List
// ============================================================================
const ApplicationsList = ({ user }) => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/applications`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      const filtered = user.role === 'planner' ? data.filter(a => a.plannerId === user.id || a.stage === 'planning_review') : data;
      setApplications(Array.isArray(filtered) ? filtered : []);
    } catch { setApplications([]); } finally { setLoading(false); }
  };
  React.useEffect(() => { load(); }, []);

  if (loading) return <LoadingState text="Loading applications…" />;

  const isApplicant = user.role === 'applicant';
  const canCreate = canAccess(user.role, '/applications/new');

  return (
    <div className="page-content">
      <div className="page-header">
        <div><h2>{isApplicant ? 'My Applications' : 'All Applications'}</h2><p>{applications.length} application{applications.length === 1 ? '' : 's'} on record.</p></div>
        {canCreate && <Link to="/applications/new" className="btn btn-primary"><Icon name="plus" size={18} /> {isApplicant ? 'New Application' : 'Register Application'}</Link>}
      </div>
      {applications.length === 0 && (
        <EmptyState icon="applications" title={isApplicant ? 'No applications yet' : 'No applications on record'} description={isApplicant ? 'Submit your first application.' : 'No applications to review.'} />
      )}
      {applications.length > 0 && (
        <table className="table app-table">
          <thead><tr><th>Reference</th><th>Permit Type</th><th>Applicant</th><th>Status</th><th>Stage</th><th className="actions-col">Action</th></tr></thead>
          <tbody>{applications.map((app) => (
            <tr key={app.id}><td>{app.referenceNumber}</td><td>{app.permitType}</td><td>{app.applicant?.fullName || '—'}</td>
              <td><span className={`badge ${app.status === 'approved' ? 'bg-success' : app.status === 'rejected' ? 'bg-danger' : 'bg-secondary'}`}>{app.status.replace(/_/g, ' ')}</span></td>
              <td>{app.stage}</td><td className="actions-col"><Link className="btn btn-sm btn-outline-social" to={`/applications/${app.id}`}>View</Link></td></tr>
          ))}</tbody>
        </table>
      )}
    </div>
  );
};

// ============================================================================
// Application Form
// ============================================================================
const OtherSelect = ({ id, label, value, other, onChange, onOtherChange, options, placeholder = 'Select…', required = false }) => {
  const isOther = value === '__other__';
  return (
    <div>
      <label className="form-label" htmlFor={id}>{label}{required && <span className="form-required"> *</span>}</label>
      <select id={id} className="form-select" value={isOther ? '__other__' : value}
        onChange={(e) => {
          const v = e.target.value;
          onChange(v);
          if (onOtherChange) onOtherChange(v === '__other__' ? '' : '');
        }}
        required={!isOther && required}>
        <option value="">{placeholder}</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
        <option value="__other__">Others…</option>
      </select>
      {isOther && (
        <input className="form-control mt-2" value={other || ''} placeholder={`Enter ${label.toLowerCase()}`}
          onChange={(e) => onOtherChange && onOtherChange(e.target.value)} />
      )}
    </div>
  );
};

const ApplicationForm = ({ user }) => {
  const [form, setForm] = useState({ permitType: '', permitTypeOther: '', category: '', plotNumber: '', ward: '', township: '', description: '', size: '', purpose: '', siteId: '', area: '', province: '', zone: '', constituency: '', categoryOther: '', sizeOther: '', purposeOther: '', wardOther: '', townshipOther: '', areaOther: '', zoneOther: '', constituencyOther: '', provinceOther: '' });
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');
  const [sites, setSites] = useState([]);
  const [mapSelected, setMapSelected] = useState(null);
  const navigate = useNavigate();

  const locOptions = (key) => {
    const p = form.province;
    if (p === '__other__') return [];
    const loc = ZAMBIA_LOCATIONS[p] || {};
    if (key === 'ward') return loc.wards || [];
    if (key === 'constituency') return loc.constituencies || [];
    if (key === 'township') return loc.townships || [];
    if (key === 'area') return loc.areas || [];
    if (key === 'zone') return ['Zone A', 'Zone B', 'Zone C', 'Zone D', 'Zone E'];
    return [];
  };

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${API}/sites`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json()).then(d => setSites(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.permitType || !form.description) { setError('Permit type and description are required'); return; }
    try {
      const token = localStorage.getItem('token');
      const resolve = (k) => form[k] === '__other__' ? (form[k + 'Other'] || '') : form[k];
      const payload = {
        permitType: form.permitType,
        category: resolve('category'),
        plotNumber: form.plotNumber,
        ward: resolve('ward'),
        township: resolve('township'),
        description: form.description,
        size: resolve('size'),
        purpose: resolve('purpose'),
        siteId: form.siteId || null,
        area: resolve('area'),
        province: form.province === '__other__' ? form.provinceOther : form.province,
        zone: resolve('zone'),
        constituency: resolve('constituency'),
      };
      const res = await fetch(`${API}/applications`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const created = await res.json();
        for (const file of files) {
          const dataUrl = await new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.readAsDataURL(file); });
          await fetch(`${API}/documents`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ name: file.name, originalName: file.name, type: file.type || 'application/octet-stream', url: dataUrl, relatedTo: 'application', relatedId: created.id }) });
        }
        navigate('/applications');
      } else { setError('Failed to submit'); }
    } catch { setError('Failed to submit'); }
  };

  const handleMapSelect = (data) => {
    setMapSelected(data);
    const province = data.province || data.name || '';
    const loc = ZAMBIA_LOCATIONS[province] || {};
    const defaults = {
      ward: loc.wards?.[0] || '',
      constituency: loc.constituencies?.[0] || '',
      township: loc.townships?.[0] || data.capital || '',
      area: loc.areas?.[0] || data.name || '',
      zone: 'Zone A',
    };
    const resolve = (key, value) => {
      if (!value) return { [key]: '', [key + 'Other']: '' };
      const opts = key === 'ward' ? loc.wards || [] : key === 'constituency' ? loc.constituencies || [] : key === 'township' ? loc.townships || [] : key === 'area' ? loc.areas || [] : ['Zone A', 'Zone B', 'Zone C', 'Zone D', 'Zone E'];
      return opts.includes(value) ? { [key]: value, [key + 'Other']: '' } : { [key]: '__other__', [key + 'Other']: value };
    };
    setForm(prev => ({
      ...prev,
      province,
      provinceOther: '',
      ...resolve('township', defaults.township),
      ...resolve('area', defaults.area),
      ...resolve('ward', defaults.ward),
      ...resolve('zone', defaults.zone),
      ...resolve('constituency', defaults.constituency),
    }));
  };

  return (
    <div className="py-4">
      <h2>{user.role === 'clerk' ? 'Register Application' : 'New Application'}</h2>
      {error && <div className="alert alert-danger">{error}</div>}

      {/* Application Process Progress Stamp */}
      <div className="card mb-4">
        <div className="card-body">
          <h6 className="mb-3">Application Process Progress</h6>
          <div className="d-flex justify-content-between align-items-center progress-stamp" style={{ gap: '4px' }}>
            {['Submitted', 'Under Review', 'Site Inspection', 'Committee', 'Approved'].map((step, i) => (
              <div key={step} className="text-center" style={{ flex: 1 }}>
                <div style={{
                  width: '32px', height: '32px', borderRadius: '50%', margin: '0 auto 4px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: i === 0 ? '#0d6efd' : '#e9ecef',
                  color: i === 0 ? '#fff' : '#6c757d',
                  fontWeight: 'bold', fontSize: '0.85rem',
                  border: i === 0 ? '2px solid #0d6efd' : '2px solid #dee2e6'
                }}>
                  {i + 1}
                </div>
                <small style={{ fontSize: '0.7rem', color: i === 0 ? '#0d6efd' : '#6c757d' }}>{step}</small>
              </div>
            ))}
          </div>
          <div className="progress mt-3" style={{ height: '6px' }}>
            <div className="progress-bar" role="progressbar" style={{ width: '0%' }} aria-valuenow={0} aria-valuemin={0} aria-valuemax={100}></div>
          </div>
          <p className="text-muted small mt-2 mb-0">Step 1 of 5 — Complete the form below to submit your application.</p>
        </div>
      </div>

      <ZambianSiteMap onSelect={handleMapSelect} />
      {mapSelected && <div className="alert alert-success mt-3"><Icon name="map-pin" size={16} /> Map selected <strong>{mapSelected.name || mapSelected.area}</strong> — Province: <strong>{mapSelected.province}</strong>, Ward: <strong>{mapSelected.ward}</strong>, Zone: <strong>{mapSelected.zone}</strong>, Constituency: <strong>{mapSelected.constituency}</strong></div>}

<form onSubmit={handleSubmit} className="row g-3 mb-4">
        <div className="col-md-6 mt-3">
          <label className="form-label">Permit Type <span className="form-required">*</span></label>
          <select className="form-select" value={form.permitType} onChange={e => setForm(prev => ({ ...prev, permitType: e.target.value }))} required>
            <option value="">Select type</option>
            <option value="Building Permit">Building Permit</option>
            <option value="Trading Licence">Trading Licence</option>
            <option value="Land Allocation">Land Allocation</option>
            <option value="__other__">Others…</option>
          </select>
          {form.permitType === '__other__' && (
            <input className="form-control mt-2" value={form.permitTypeOther} placeholder="Enter permit type" onChange={e => setForm(prev => ({ ...prev, permitTypeOther: e.target.value }))} />
          )}
        </div>
        <div className="col-md-6 mt-3">
          <OtherSelect id="app-category" label="Category" value={form.category} other={form.categoryOther}
            onChange={(v) => setForm(prev => ({ ...prev, category: v, categoryOther: v === '__other__' ? '' : prev.categoryOther }))}
            onOtherChange={(v) => setForm(prev => ({ ...prev, categoryOther: v }))}
            options={['Residential', 'Commercial', 'Industrial', 'Agricultural', 'Public/Government', 'Mixed Use']}
            placeholder="Select category" />
        </div>
        <div className="col-md-6"><label className="form-label">Plot Number</label><input className="form-control" value={form.plotNumber} onChange={e => setForm(prev => ({ ...prev, plotNumber: e.target.value }))} /></div>
        <div className="col-md-6 mt-3">
          <label className="form-label">Site</label>
          <select className="form-select" value={form.siteId} onChange={e => setForm(prev => ({ ...prev, siteId: e.target.value }))}>
            <option value="">No site</option>{sites.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="col-md-6 mt-3">
          <OtherSelect id="app-ward" label="Ward" value={form.ward} other={form.wardOther}
            onChange={(v) => setForm(prev => ({ ...prev, ward: v, wardOther: v === '__other__' ? '' : prev.wardOther }))}
            onOtherChange={(v) => setForm(prev => ({ ...prev, wardOther: v }))}
            options={locOptions('ward')} placeholder="Select ward" />
        </div>
        <div className="col-md-6 mt-3">
          <OtherSelect id="app-township" label="Township" value={form.township} other={form.townshipOther}
            onChange={(v) => setForm(prev => ({ ...prev, township: v, townshipOther: v === '__other__' ? '' : prev.townshipOther }))}
            onOtherChange={(v) => setForm(prev => ({ ...prev, townshipOther: v }))}
            options={locOptions('township')} placeholder="Select township" />
        </div>
        <div className="col-md-6 mt-3">
          <OtherSelect id="app-area" label="Area / Place" value={form.area} other={form.areaOther}
            onChange={(v) => setForm(prev => ({ ...prev, area: v, areaOther: v === '__other__' ? '' : prev.areaOther }))}
            onOtherChange={(v) => setForm(prev => ({ ...prev, areaOther: v }))}
            options={locOptions('area')} placeholder="Select area" />
        </div>
        <div className="col-md-6 mt-3">
          <OtherSelect id="app-province" label="Province" value={form.province} other={form.provinceOther}
            onChange={(v) => setForm(prev => ({ ...prev, province: v, provinceOther: v === '__other__' ? '' : prev.provinceOther }))}
            onOtherChange={(v) => setForm(prev => ({ ...prev, provinceOther: v }))}
            options={ZAMBIA_PROVINCES.map(p => p.name)} placeholder="Select province" />
        </div>
        <div className="col-md-6 mt-3">
          <OtherSelect id="app-zone" label="Zone" value={form.zone} other={form.zoneOther}
            onChange={(v) => setForm(prev => ({ ...prev, zone: v, zoneOther: v === '__other__' ? '' : prev.zoneOther }))}
            onOtherChange={(v) => setForm(prev => ({ ...prev, zoneOther: v }))}
            options={['Zone A', 'Zone B', 'Zone C', 'Zone D', 'Zone E']} placeholder="Select zone" />
        </div>
        <div className="col-md-6 mt-3">
          <OtherSelect id="app-constituency" label="Constituency" value={form.constituency} other={form.constituencyOther}
            onChange={(v) => setForm(prev => ({ ...prev, constituency: v, constituencyOther: v === '__other__' ? '' : prev.constituencyOther }))}
            onOtherChange={(v) => setForm(prev => ({ ...prev, constituencyOther: v }))}
            options={locOptions('constituency')} placeholder="Select constituency" />
        </div>
        <FormField label="Description" id="app-description" as="textarea" value={form.description} onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))} required rows={3} />
        <div className="col-md-6 mt-3">
          <OtherSelect id="app-size" label="Size" value={form.size} other={form.sizeOther}
            onChange={(v) => setForm(prev => ({ ...prev, size: v, sizeOther: v === '__other__' ? '' : prev.sizeOther }))}
            onOtherChange={(v) => setForm(prev => ({ ...prev, sizeOther: v }))}
            options={['Under 500 sqm', '500–1,000 sqm', '1,000–5,000 sqm', '5,000–20,000 sqm', 'Over 20,000 sqm']}
            placeholder="Select size" />
        </div>
        <div className="col-md-6 mt-3">
          <OtherSelect id="app-purpose" label="Purpose" value={form.purpose} other={form.purposeOther}
            onChange={(v) => setForm(prev => ({ ...prev, purpose: v, purposeOther: v === '__other__' ? '' : prev.purposeOther }))}
            onOtherChange={(v) => setForm(prev => ({ ...prev, purposeOther: v }))}
            options={['Residential', 'Commercial', 'Industrial', 'Agricultural', 'Public/Government', 'Mixed Use']}
            placeholder="Select purpose" />
        </div>
        <div className="col-12"><label className="form-label">Supporting Documents</label><input type="file" className="form-control" multiple accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.gif" onChange={(e) => setFiles(Array.from(e.target.files || []))} /></div>
        <div className="col-12"><button className="btn btn-primary w-100" type="submit">{user.role === 'clerk' ? 'Register Application' : 'Submit Application'}</button></div>
      </form>
    </div>
  );
};

// ============================================================================
// Application Detail
// ============================================================================
const ApplicationDetail = ({ user }) => {
  const { id } = useParams();
  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      const where = user.role === 'applicant' ? { createdBy: user.id } : {};
      const res = await fetch(`${API}/applications/${id}`, { headers });
      if (res.status === 404) { setError('Not found'); setLoading(false); return; }
      const data = await res.json();
      if (user.role === 'applicant' && data.createdBy !== user.id) { setError('You can only view your own applications'); setLoading(false); return; }
      setApp(data);
    } catch { setError('Failed to load'); } finally { setLoading(false); }
  };
  React.useEffect(() => { load(); }, [id]);

  if (loading) return <LoadingState text="Loading application…" />;
  if (error) return <ErrorState title="Not found" message={error} backLabel="Back" backHref="/applications" />;
  if (!app) return <div className="py-4">Not found</div>;

  const isApplicant = user.role === 'applicant';
  const isFinal = app.status === 'approved' || app.status === 'rejected';

  return (
    <div className="page-content">
      <div className="page-header">
        <div><h2>Application {app.referenceNumber}</h2><p>{app.permitType} · {app.category || 'General'}</p></div>
        <Link to="/applications" className="btn btn-outline-social">Back</Link>
        {user.role === 'clerk' && app.stage === 'clerk_review' && (
          <Link to={`/clerk/checklist/${id}`} className="btn btn-primary"><Icon name="documents" size={18} /> Review Documents</Link>
        )}
        {user.role === 'planner' && (app.stage === 'planning_review' || app.plannerId === user.id) && (
          <Link to={`/planner/review/${id}`} className="btn btn-primary"><Icon name="inspections" size={18} /> Planner Review</Link>
        )}
        {user.role === 'director' && (app.stage === 'committee' || app.stage === 'director_decision') && (
          <Link to={`/director/decision/${id}`} className="btn btn-primary"><Icon name="check" size={18} /> Director Decision</Link>
        )}
      </div>

      <div className="row g-4">
        <div className="col-md-4">
          <div className="card">
            <div className="card-body">
              <h5>Status</h5>
              <p className={`badge ${app.status === 'approved' ? 'bg-success' : app.status === 'rejected' ? 'bg-danger' : 'bg-secondary'} mb-3`} style={{ fontSize: '1.2rem' }}>{app.status.replace(/_/g, ' ')}</p>
              <p className="text-muted small">Stage: <strong>{app.stage}</strong></p>
              <p className="text-muted small">Payment: <span className="badge bg-info">{app.isPaid ? 'Paid' : 'Not Paid'}</span></p>
            </div>
          </div>
        </div>
        <div className="col-md-8">
          <div className="card">
            <div className="card-body">
              <h5>Details</h5>
              <p><strong>Reference:</strong> {app.referenceNumber}</p>
              <p><strong>Permit Type:</strong> {app.permitType}</p>
              <p><strong>Category:</strong> {app.category || '—'}</p>
              <p><strong>Plot Number:</strong> {app.plotNumber || '—'}</p>
              <p><strong>Ward:</strong> {app.ward || '—'} | <strong>Township:</strong> {app.township || '—'}</p>
              <p><strong>Description:</strong> {app.description}</p>
              <p><strong>Applicant:</strong> {app.applicant?.fullName || '—'}</p>
              <p><strong>Site:</strong> {app.site?.name || 'Not linked'}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4 mt-4">
        <div className="col-md-8">
          <div className="card">
            <div className="card-header d-flex justify-content-between align-items-center"><strong>Documents</strong>
             <label className="btn btn-sm btn-primary mb-0" style={{ cursor: 'pointer' }}>
               Attach File
               <input type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.gif" hidden onChange={async (e) => {
                 const file = e.target.files?.[0];
                 if (!file) return;
                 const token = localStorage.getItem('token');
                 const reader = new FileReader();
                 reader.onload = async () => {
                   try {
                     await fetch(`${API}/documents`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ name: file.name, originalName: file.name, type: file.type || 'application/octet-stream', url: reader.result, relatedTo: 'application', relatedId: app.id }) });
                     load();
                   } catch {}
                 };
                 reader.readAsDataURL(file);
                 e.target.value = '';
               }} />
             </label>
           </div>
            <div className="card-body p-0">
              <table className="table table-sm mb-0">
                <thead><tr><th>Name</th><th>Type</th><th>Uploaded</th></tr></thead>
                <tbody>
                  {(app.documents || []).length === 0 && <tr><td colSpan="3" className="table-empty">No documents.</td></tr>}
                  {(app.documents || []).map((d, i) => <tr key={i}><td>{d.name}</td><td>{d.type}</td><td>{new Date(d.uploadedAt).toLocaleDateString()}</td></tr>)}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card">
            <div className="card-header"><strong>{isApplicant ? 'Messages' : 'Internal Notes'}</strong></div>
            <div className="card-body p-0">
              <div className="list-group list-group-flush">
                {(app.caseNotes || []).length === 0 && <div className="list-group-item text-muted text-center">No notes.</div>}
                {(app.caseNotes || []).map((n, i) => (
                  <div key={i} className="list-group-item"><div className="d-flex justify-content-between"><strong>{n.author?.fullName || 'Staff'}</strong><small className={`text-muted ${n.isInternal ? 'fw-bold' : ''}`}>{n.isInternal ? 'INTERNAL' : 'Public'}</small></div><p className="mb-1" style={{ fontSize: '0.9rem' }}>{n.note}</p><small className="text-muted">{new Date(n.createdAt).toLocaleString()}</small></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Clerk Inbox
// ============================================================================
const ClerkInbox = ({ user }) => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/applications`, { headers: { Authorization: `Bearer ${token}`, 'Cache-Control': 'no-cache' }, cache: 'no-store' });
      const data = await res.json();
      // Clerk inbox shows only applications at clerk_review stage
      setApplications(Array.isArray(data) ? data.filter(a => a.stage === 'clerk_review') : []);
    } catch { setApplications([]); } finally { setLoading(false); }
  };
  React.useEffect(() => { load(); }, []);

  if (loading) return <LoadingState text="Loading inbox…" />;

  return (
    <div className="page-content">
      <div className="page-header">
        <div><h2>Clerk Inbox</h2><p>{applications.length} application{applications.length === 1 ? '' : 's'} awaiting document review.</p></div>
        <button type="button" className="btn btn-outline-social" onClick={() => load()} disabled={loading}>Refresh</button>
      </div>
      {applications.length === 0 && <EmptyState icon="applications" title="Inbox empty" description="No applications awaiting clerk review." />}
      {applications.length > 0 && (
        <table className="table app-table">
          <thead><tr><th>Reference</th><th>Applicant</th><th>NRC</th><th>Permit Type</th><th>Plot</th><th>Paid</th><th className="actions-col">Action</th></tr></thead>
          <tbody>{applications.map((app) => (
            <tr key={app.id}><td>{app.referenceNumber}</td><td>{app.applicant?.fullName || '—'}</td>
              <td>{app.applicant?.nrcOrPassportNumber || '—'}</td><td>{app.permitType}</td><td>{app.plotNumber || '—'}</td>
              <td><span className="badge bg-info">{app.isPaid ? 'Paid' : 'Not Paid'}</span></td>
              <td className="actions-col"><Link className="btn btn-sm btn-outline-social" to={`/clerk/checklist/${app.id}`}>Review Documents</Link></td></tr>
          ))}</tbody>
        </table>
      )}
    </div>
  );
};

// ============================================================================
// Clerk Checklist
// ============================================================================
const ClerkChecklistPage = ({ user }) => {
  const { id } = useParams();
  const [app, setApp] = useState(null);
  const [checklist, setChecklist] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      const [appRes, docRes] = await Promise.all([
        fetch(`${API}/applications/${id}`, { headers }),
        fetch(`${API}/documents`, { headers }),
      ]);
      const appData = await appRes.json();
      const allDocs = await docRes.json();
      setApp(appData);
      setDocuments(Array.isArray(allDocs) ? allDocs.filter(d => d.relatedId === id && d.relatedTo === 'application') : []);
      const clerkRes = await fetch(`${API}/applications/${id}`, { headers });
      const appFull = await clerkRes.json();
      // ClerkChecklist association may not be included in the API fetch;
      // fall back to a default empty checklist so the clerk can proceed
      const storedChecklist = appFull.clerkChecklists?.[0];
      setChecklist(
        storedChecklist ||
        {
          nrcAttached: false,
          titleDeedAttached: false,
          sitePlanAttached: false,
          pacraAttached: false,
          applicantDetailsVerified: false,
          documentsComplete: false,
          clerkNotes: '',
          clerkId: null,
        }
      );
    } catch { setError('Failed to load'); } finally { setLoading(false); }
  };
  React.useEffect(() => { load(); }, [id]);

  if (loading) return <LoadingState text="Loading checklist…" />;
  if (error) return <ErrorState title="Error" message={error} backLabel="Back" backHref="/clerk/inbox" />;
  if (!app) return <div className="py-4">Not found</div>;

  const handleAction = async (action) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API}/applications/${id}/clerk-action`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        // Clerk action succeeded; the backend updates the application stage
        // and creates a case note. The checklist state is already synced via
        // updateChecklist PATCHes; no need to call load() which would reset it.
        setError('');
        if (action === 'accept') {
          // Success - clear error and allow natural UI flow
          // Application has been forwarded; component will re-render with updated data
        }
      } else { setError(data.error || 'Failed to ' + (action === 'accept' ? 'forward application' : 'perform action')); }
    } catch { setError('Failed to connect to server'); }
  };

  const updateChecklist = async (field, value) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API}/applications/${id}/clerk-checklist`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ [field]: value }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setChecklist(prev => {
          const updated = { ...prev, [field]: value };
          return {
            ...updated,
            documentsComplete:
              updated.nrcAttached &&
              updated.titleDeedAttached &&
              updated.sitePlanAttached &&
              updated.pacraAttached &&
              updated.applicantDetailsVerified,
          };
        });
      } else { setError('Failed to update'); }
    } catch { setError('Failed to connect to server'); }
  };

  const docsComplete = checklist ? (
    checklist.nrcAttached && checklist.titleDeedAttached && checklist.sitePlanAttached && checklist.pacraAttached && checklist.applicantDetailsVerified
  ) : false;

  return (
    <div className="page-content">
      <div className="page-header">
        <div><h2>Document Checklist</h2><p>{app.referenceNumber} · {app.applicant?.fullName}</p></div>
        <Link to="/clerk/inbox" className="btn btn-outline-social">Back to Inbox</Link>
        {docsComplete && <Link to={`/clerk/receipt/${id}`} className="btn btn-primary"><Icon name="documents" size={18} /> Print Acknowledgement Receipt</Link>}
      </div>

      <div className="row g-4">
        <div className="col-md-6">
          <div className="card">
            <div className="card-header"><strong>Verify Documents</strong></div>
            <div className="card-body">
              <div className="form-group mb-3"><label className="form-label">NRC attached</label><div className="form-check"><input className="form-check-input" type="checkbox" checked={!!checklist?.nrcAttached} onChange={() => updateChecklist('nrcAttached', !checklist?.nrcAttached)} /></div></div>
              <div className="form-group mb-3"><label className="form-label">Title Deed attached</label><div className="form-check"><input className="form-check-input" type="checkbox" checked={!!checklist?.titleDeedAttached} onChange={() => updateChecklist('titleDeedAttached', !checklist?.titleDeedAttached)} /></div></div>
              <div className="form-group mb-3"><label className="form-label">Site Plan attached</label><div className="form-check"><input className="form-check-input" type="checkbox" checked={!!checklist?.sitePlanAttached} onChange={() => updateChecklist('sitePlanAttached', !checklist?.sitePlanAttached)} /></div></div>
              <div className="form-group mb-3"><label className="form-label">PACRA certificate attached</label><div className="form-check"><input className="form-check-input" type="checkbox" checked={!!checklist?.pacraAttached} onChange={() => updateChecklist('pacraAttached', !checklist?.pacraAttached)} /></div></div>
              <div className="form-group mb-3"><label className="form-label">Applicant details verified</label><div className="form-check"><input className="form-check-input" type="checkbox" checked={!!checklist?.applicantDetailsVerified} onChange={() => updateChecklist('applicantDetailsVerified', !checklist?.applicantDetailsVerified)} /></div></div>
              <div className="alert alert-info">{docsComplete ? 'All documents verified.' : 'Incomplete - cannot accept yet.'}</div>
            </div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card">
            <div className="card-header"><strong>Action</strong></div>
            <div className="card-body">
              <p>Uploaded documents:</p>
              <ul className="list-group list-group-flush mb-3">
                {documents.length === 0 && <li className="list-group-item text-muted">None yet.</li>}
                {documents.map((d, i) => <li key={i} className="list-group-item">{d.name} <span className="badge bg-secondary float-end">{d.type}</span></li>)}
              </ul>
              {docsComplete && app.stage === 'clerk_review' ? (
                <>
                  <button className="btn btn-primary w-100 mb-2" onClick={() => handleAction('accept')} disabled={submitting}>{submitting ? 'Forwarding…' : 'Accept & Forward to Planner'}</button>
                  <button className="btn btn-outline-danger w-100" onClick={() => { const r = prompt('Reason for return:'); if (r) { fetch(`${API}/applications/${id}/clerk-action`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ action: 'return', clerkNotes: r }) }).then(() => load()); } }}>Return to Applicant</button>
                </>
              ) : docsComplete ? (
                <button className="btn btn-outline-secondary w-100" disabled>Already processed ({app.stage})</button>
              ) : (
                <button className="btn btn-outline-secondary w-100" disabled>Complete checklist first</button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Clerk Acknowledgement Receipt (printable)
// ============================================================================
const ClerkReceiptPage = ({ user }) => {
  const { id } = useParams();
  const [app, setApp] = useState(null);
  const [checklist, setChecklist] = useState(null);
  const [applicant, setApplicant] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      const [appRes, appFullRes] = await Promise.all([
        fetch(`${API}/applications/${id}`, { headers }),
        fetch(`${API}/applicants`, { headers }),
      ]);
      const appData = await appRes.json();
      const allApplicants = await appFullRes.json();
      setApp(appData);
      setApplicant(Array.isArray(allApplicants) ? allApplicants.find((a) => a.id === appData.createdBy) : null);
      setChecklist(appData.clerkChecklists?.[0] || null);
    } catch { } finally { setLoading(false); }
  };
  React.useEffect(() => { load(); }, [id]);

  const printReceipt = () => window.print();

  if (loading) return <LoadingState text="Loading receipt…" />;
  if (!app) return <div className="py-4">Not found</div>;

  const docsComplete = checklist ? (
    checklist.nrcAttached && checklist.titleDeedAttached && checklist.sitePlanAttached && checklist.pacraAttached && checklist.applicantDetailsVerified
  ) : false;

  return (
    <div className="page-content receipt">
      <div className="page-header">
        <div><h2>Acknowledgement Receipt</h2><p>PACE — Permit &amp; Application Council Engine</p></div>
        <div className="receipt-actions">
          <button className="btn btn-primary" onClick={printReceipt}><Icon name="printer" size={18} /> Print Receipt</button>
          <Link to="/clerk/inbox" className="btn btn-outline-social">Back to Inbox</Link>
        </div>
      </div>

      <div className="receipt-card">
        <div className="receipt-header">
          <strong>LUSAKA CITY COUNCIL</strong>
          <p>PACE Permit &amp; Application Council Engine</p>
          <p className="receipt-meta">Application Reference: <strong>{app.referenceNumber}</strong></p>
          <p className="receipt-meta">Date: {new Date().toLocaleDateString()}</p>
        </div>

        <div className="receipt-body">
          <p><strong>Applicant:</strong> {app.applicant?.fullName || (applicant ? applicant.fullName : '—')}</p>
          <p><strong>NRC / Passport:</strong> {app.applicant?.nrcOrPassportNumber || (applicant ? applicant.nrcOrPassportNumber : '—')}</p>
          <p><strong>Phone:</strong> {app.applicant?.phoneNumber || (applicant ? applicant.phoneNumber : '—')}</p>
          <p><strong>Permit Type:</strong> {app.permitType}</p>
          <p><strong>Category:</strong> {app.category || '—'}</p>
          <p><strong>Plot Number:</strong> {app.plotNumber || '—'}</p>
          <p><strong>Ward:</strong> {app.ward || '—'} | <strong>Township:</strong> {app.township || '—'}</p>
          <p><strong>Description:</strong> {app.description}</p>
          <p><strong>Status:</strong> {app.status.replace(/_/g, ' ')}</p>
          <p><strong>Payment:</strong> {app.isPaid ? 'Paid' : 'Not Paid'}</p>
        </div>

        {docsComplete && (
          <div className="receipt-body">
            <p><strong>Clerk Verification:</strong> All documents verified (NRC, Title Deed, Site Plan, PACRA, applicant details).</p>
            <p><strong>Clerk Notes:</strong> {checklist.clerkNotes || 'Documents complete, forwarded to Planning.'}</p>
            <p><strong>Action:</strong> Application accepted and forwarded to Planner for technical review.</p>
          </div>
        )}

        <div className="receipt-footer">
          <p>This acknowledgement confirms receipt of your application. It is NOT a permit approval.</p>
          <p>Track your application status at the PACE portal using reference number {app.referenceNumber}.</p>
        </div>
      </div>

      <div className="receipt-hint" style={{ marginTop: 14, fontSize: '0.85rem', color: 'var(--muted)' }}>
        Tip: Use the Print Receipt button above (or Ctrl+P / Cmd+P) to print or save as PDF.
      </div>
    </div>
  );
};

// ============================================================================
// Planner Review
// ============================================================================
const PlannerReviewPage = ({ user }) => {
  const { id } = useParams();
  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [recommendation, setRecommendation] = useState('');
  const [notes, setNotes] = useState('');
  const [previousApplications, setPreviousApplications] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/applications/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setApp(data);
      setPreviousApplications(Array.isArray(data.previousApplications) ? data.previousApplications : []);
    } catch { } finally { setLoading(false); }
  };
  React.useEffect(() => { load(); }, [id]);

  if (loading) return <LoadingState text="Loading application…" />;
  if (!app) return <div className="py-4">Not found</div>;
  if (error) return <div className="py-4"><div className="alert alert-danger">{error}</div><button className="btn btn-primary" onClick={load}>Retry</button></div>;

  const handleForward = async () => {
    if (!recommendation || !notes) {
      setError('Please select a recommendation and enter technical notes before forwarding.');
      return;
    }
    const token = localStorage.getItem('token');
    try {
      setSubmitting(true);
      const res = await fetch(`${API}/applications/${id}/planner-action`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'review', recommendation, notes, forwardToDirector: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        await load();
      } else { setError(data.error || 'Failed to forward to Director'); }
    } catch { setError('Failed to connect to server'); } finally { setSubmitting(false); }
  };

  const handleReturn = async () => {
    const r = prompt('Reason for return to clerk:');
    if (!r) return;
    const token = localStorage.getItem('token');
    try {
      await fetch(`${API}/applications/${id}/planner-action`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'review', returnToClerk: true, notes: r }),
      });
      load();
    } catch { }
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <div><h2>Planner Review</h2><p>{app.referenceNumber} · {app.permitType}</p></div>
        <Link to="/applications" className="btn btn-outline-social">Back</Link>
      </div>

      <div className="card mb-4">
        <div className="card-body">
          <h5>Application Details</h5>
          <p><strong>Applicant:</strong> {app.applicant?.fullName}</p>
          <p><strong>Description:</strong> {app.description}</p>
          <p><strong>Plot:</strong> {app.plotNumber} | <strong>Ward:</strong> {app.ward}</p>
          <p><strong>Clerk Notes:</strong> {app.clerkChecklists?.[0]?.clerkNotes || 'None'}</p>
        </div>
      </div>

      {previousApplications.length > 0 && (
        <div className="card mb-4">
          <div className="card-body">
            <h5>Previous Applications on Same Plot ({app.plotNumber})</h5>
            <table className="table table-sm mb-0">
              <thead><tr><th>Reference</th><th>Permit Type</th><th>Status</th><th>Date</th></tr></thead>
              <tbody>{previousApplications.map((p) => <tr key={p.id}><td>{p.referenceNumber}</td><td>{p.permitType}</td><td>{p.status}</td><td>{new Date(p.createdAt).toLocaleDateString()}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-body">
          <h5>Technical Recommendation</h5>
          <FormField label="Recommendation" id="rec" as="select" value={recommendation} onChange={(e) => setRecommendation(e.target.value)} required>
            <option value="">Select recommendation</option>
            <option value="Recommend for Approval">Recommend for Approval</option>
            <option value="Recommend for Rejection">Recommend for Rejection</option>
          </FormField>
          <FormField label="Technical Notes / Reasons" id="notes" as="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} required rows={4} />
          <div className="d-flex gap-2 mt-3">
            <button className="btn btn-primary" onClick={handleForward} disabled={submitting}>{submitting ? 'Forwarding…' : 'Forward to Director'}</button>
            <button className="btn btn-outline-danger" onClick={handleReturn} disabled={submitting}>Return to Clerk</button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Planner Inspection
// ============================================================================
const PlannerInspectionPage = ({ user }) => {
  const { id } = useParams();
  const [app, setApp] = useState(null);
  const [form, setForm] = useState({ inspectionDate: '', gpsCoordinates: '', photographs: [], boundarySketch: '', findings: '', recommendation: '', conditions: '', validityPeriod: '' });
  const [error, setError] = useState('');
  const [sites, setSites] = useState([]);
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const [aRes, sRes] = await Promise.all([
        fetch(`${API}/applications/${id}`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API}/sites`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      setApp(await aRes.json());
      setSites(Array.isArray(await sRes.json()) ? await sRes.json() : []);
    } catch { } finally { setLoading(false); }
  };
  const [loading, setLoading] = useState(true);
  React.useEffect(() => { load(); }, [id]);

  if (loading) return <LoadingState text="Loading…" />;
  if (!app) return <div className="py-4">Not found</div>;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/inspections`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...form, applicationId: id, siteId: form.siteId || app.siteId }),
      });
      if (res.ok) { navigate('/applications'); } else { setError('Failed'); }
    } catch { setError('Failed'); }
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <div><h2>Site Inspection</h2><p>{app.referenceNumber}</p></div>
        <Link to="/applications" className="btn btn-outline-social">Back</Link>
      </div>
      {error && <div className="alert alert-danger">{error}</div>}
      <form onSubmit={handleSubmit} className="row g-3 mb-4">
        <div className="col-md-6"><label className="form-label">Site</label><select className="form-select" value={form.siteId} onChange={e => setForm({ ...form, siteId: e.target.value })} required>
          <option value="">Select site</option>{sites.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select></div>
        <div className="col-md-6"><label className="form-label">Inspection Date</label><input type="date" className="form-control" value={form.inspectionDate} onChange={e => setForm({ ...form, inspectionDate: e.target.value })} required /></div>
        <div className="col-12"><label className="form-label">GPS Coordinates</label><input className="form-control" value={form.gpsCoordinates} onChange={e => setForm({ ...form, gpsCoordinates: e.target.value })} placeholder="lat,lng" /></div>
        <div className="col-12"><label className="form-label">Findings</label><textarea className="form-control" value={form.findings} onChange={e => setForm({ ...form, findings: e.target.value })} /></div>
        <div className="col-12"><label className="form-label">Recommendation</label><input className="form-control" value={form.recommendation} onChange={e => setForm({ ...form, recommendation: e.target.value })} /></div>
        <div className="col-12"><label className="form-label">Conditions</label><textarea className="form-control" value={form.conditions} onChange={e => setForm({ ...form, conditions: e.target.value })} /></div>
        <div className="col-12"><button className="btn btn-primary w-100">Record Inspection</button></div>
      </form>
    </div>
  );
};

// ============================================================================
// Director Decision
// ============================================================================
const DirectorDecisionPage = ({ user }) => {
  const { id } = useParams();
  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [decisionReason, setDecisionReason] = useState('');
  const [notes, setNotes] = useState('');
  const [permit, setPermit] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/applications/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      setApp(await res.json());
    } catch { } finally { setLoading(false); }
  };
  React.useEffect(() => { load(); }, [id]);

  if (loading) return <LoadingState text="Loading application…" />;
  if (!app) return <div className="py-4">Not found</div>;

  const isApproved = app.status === 'approved';
  const isRejected = app.status === 'rejected';

  const handleAction = async (action) => {
    const token = localStorage.getItem('token');
    try {
      setSubmitting(true);
      setError('');
      const res = await fetch(`${API}/applications/${id}/clerk-action`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action, clerkNotes: checklist?.clerkNotes || '' }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setError('');
        await load();
      } else { setError(data.error || 'Failed to ' + (action === 'accept' ? 'forward application' : 'perform action')); }
    } catch { setError('Failed to connect to server'); } finally { setSubmitting(false); }
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <div><h2>Director Decision</h2><p>{app.referenceNumber} · {app.permitType}</p></div>
        <Link to="/director/dashboard" className="btn btn-outline-social">Back to Dashboard</Link>
      </div>

      {isApproved && (
        <div className="alert alert-success">
          <Icon name="check" size={18} /> Application APPROVED.
          {permit ? (
            <>
              <br />Permit <strong>{permit.permitNumber}</strong> digitally signed on {new Date(permit.signedAt).toLocaleDateString()}.
              <br /><Link to={`/permits/number/${permit.permitNumber}`} className="btn btn-sm btn-outline-social mt-2"><Icon name="download" size={16} /> Download Permit</Link>
            </>
          ) : 'Permit can now be downloaded.'}
        </div>
      )}
      {isRejected && <div className="alert alert-danger"><Icon name="alert" size={18} /> Application REJECTED: {app.caseNotes?.[app.caseNotes.length - 1]?.note || ''}</div>}

      {!isApproved && !isRejected && (
        <div className="card mb-4">
          <div className="card-body">
            <h5>Review Application</h5>
            <p><strong>Applicant:</strong> {app.applicant?.fullName}</p>
            <p><strong>Description:</strong> {app.description}</p>
            <p><strong>Planner Recommendation:</strong> {app.caseNotes?.filter(n => n.isInternal).pop()?.note || 'None'}</p>
            <p><strong>Payment:</strong> {app.isPaid ? 'Paid' : 'Not Paid'}</p>
            {!app.isPaid && <div className="alert alert-warning">Cannot approve: payment not received.</div>}
            <FormField label="Decision Reason / Notes" id="decision-reason" as="textarea" value={decisionReason} onChange={(e) => setDecisionReason(e.target.value)} rows={3} />
            <div className="d-flex gap-2 mt-3">
              {!app.isPaid ? <button className="btn btn-outline-secondary" disabled>Approve</button> : <button className="btn btn-success" onClick={() => handleAction('approve')}>Approve & Sign Permit</button>}
              <button className="btn btn-danger" onClick={() => { const r = prompt('Rejection reason:'); if (r) { setDecisionReason(r); handleAction('reject'); } }}>Reject</button>
              <button className="btn btn-outline-secondary" onClick={() => { const r = prompt('Return reason to planner:'); if (r) { setNotes(r); handleAction('return'); } }}>Return to Planner</button>
            </div>
          </div>
        </div>
      )}

      {isApproved && (
        <div className="card">
          <div className="card-body">
            <h5>Generate Permit</h5>
            <p>The application is approved. Create a permit with digital signature and QR code.</p>
            <Link to="/permits/new" className="btn btn-primary"><Icon name="plus" size={18} /> Create Permit</Link>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// Director Dashboard
// ============================================================================
const DirectorDashboard = ({ user }) => {
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, approvedThisMonth: 0, rejected: 0, delayedOver14Days: 0, avgDaysToDecision: 0, byWard: [] });
  const [loading, setLoading] = useState(true);
  const [directorTotal, setDirectorTotal] = useState(0);

  const load = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const [statsRes, appsRes] = await Promise.all([
        fetch(`${API}/dashboard/stats`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API}/applications`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      const statsData = await statsRes.json();
      const allApps = await appsRes.json();
      
      // Filter applications forwarded to director (at committee or director_decision stage)
      const forwardedApps = allApps.filter(
        (a) => a.stage === 'committee' || a.stage === 'director_decision'
      );
      setDirectorTotal(forwardedApps.length);
      
      setStats({
        total: statsData.total,
        pending: statsData.pending,
        approved: statsData.approved,
        approvedThisMonth: statsData.approvedThisMonth,
        rejected: statsData.rejected,
        delayedOver14Days: statsData.delayedOver14Days,
        avgDaysToDecision: statsData.avgDaysToDecision,
        byWard: statsData.byWard,
      });
    } catch { } finally { setLoading(false); }
  };
  React.useEffect(() => { load(); }, []);

  if (loading) return <LoadingState text="Loading dashboard…" />;

  return (
    <div className="page-content">
      <div className="page-header"><div><h2>Director Dashboard</h2><p>Decision queue: applications forwarded by planners for your decision. Other metrics are system-wide.</p></div></div>

      <div className="stat-grid">
        <div className="stat-card tone-mauve"><div className="stat-icon"><Icon name="applications" size={22} /></div><div className="stat-body"><span>Forwarded to You</span><strong>{directorTotal}</strong></div></div>
        <div className="stat-card tone-neutral"><div className="stat-icon"><Icon name="notes" size={22} /></div><div className="stat-body"><span>Awaiting Decision</span><strong>{stats.pending}</strong></div></div>
        <div className="stat-card tone-pink"><div className="stat-icon"><Icon name="notes" size={22} /></div><div className="stat-body"><span>Approved</span><strong>{stats.approved}</strong></div></div>
        <div className="stat-card tone-neutral"><div className="stat-icon"><Icon name="alert" size={22} /></div><div className="stat-body"><span>Rejected</span><strong>{stats.rejected}</strong></div></div>
        <div className="stat-card tone-pink"><div className="stat-icon"><Icon name="notes" size={22} /></div><div className="stat-body"><span>Approved This Month</span><strong>{stats.approvedThisMonth}</strong></div></div>
        <div className="stat-card tone-neutral"><div className="stat-icon"><Icon name="alert" size={22} /></div><div className="stat-body"><span>Delayed &gt; 14 Days</span><strong>{stats.delayedOver14Days}</strong></div></div>
        <div className="stat-card tone-mauve"><div className="stat-icon"><Icon name="calendar" size={22} /></div><div className="stat-body"><span>Avg Days to Decision</span><strong>{stats.avgDaysToDecision}</strong></div></div>
      </div>

      {stats.byWard && stats.byWard.length > 0 && (
        <div className="card mb-4">
          <div className="card-body">
            <h5>Applications by Ward</h5>
            <table className="table table-sm mb-0">
              <thead><tr><th>Ward</th><th>Count</th></tr></thead>
              <tbody>{stats.byWard.map((w) => <tr key={w.ward}><td>{w.ward}</td><td>{w.count}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-body">
          <h5>Quick Actions</h5>
          <p>Review applications awaiting your decision:</p>
          <Link to="/applications" className="btn btn-primary mt-2"><Icon name="notes" size={18} /> Review Applications</Link>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Director Reassign
// ============================================================================
const DirectorReassignPage = ({ user }) => {
  const { id } = useParams();
  const [plannerId, setPlannerId] = useState('');
  const [error, setError] = useState('');

  const handleReassign = async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API}/applications/${id}/reassign-planner`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ plannerId }),
      });
      if (res.ok) { setError(''); alert('Reassigned'); } else { setError('Failed'); }
    } catch { setError('Failed'); }
  };

  return (
    <div className="page-content">
      <div className="page-header"><div><h2>Re-assign Planner</h2><p>Re-assign application to a different planner.</p></div></div>
      {error && <div className="alert alert-danger">{error}</div>}
      <div className="card mb-4">
        <div className="card-body">
          <FormField label="Planner ID" id="planner-id" type="text" value={plannerId} onChange={(e) => setPlannerId(e.target.value)} required />
          <button className="btn btn-primary" onClick={handleReassign}>Re-assign</button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Sites, Inspections, Stages, CaseNotes, Committees, FeeSchedules, Documents
// (Simplified list views)
// ============================================================================
const SitesList = ({ user }) => {
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  React.useEffect(() => {
    fetch(`${API}/sites`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }).then(r => r.json()).then(d => { setSites(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);
  if (loading) return <LoadingState text="Loading sites…" />;
  return (
    <div className="page-content"><div className="page-header"><div><h2>Sites</h2><p>{sites.length} sites registered.</p></div>{canAccess(user.role, '/sites/new') && <Link to="/sites/new" className="btn btn-primary"><Icon name="plus" size={18} /> Register Site</Link>}</div>
      {sites.length === 0 && <EmptyState icon="sites" title="No sites yet" description="Register a site." actionLabel="Register Site" actionHref="/sites/new" />}
      {sites.length > 0 && <table className="table table-sm"><thead><tr><th>Name</th><th>Type</th><th>Ward</th><th>Plot</th></tr></thead><tbody>{sites.map((s, i) => <tr key={s.id}><td>{s.name}</td><td>{s.type}</td><td>{s.ward}</td><td>{s.plotNumber}</td></tr>)}</tbody></table>}
    </div>
  );
};

const SiteForm = ({ user }) => {
  const [form, setForm] = useState({ name: '', type: 'land_parcel', locationGPS: '', boundaryGeojson: '', description: '', ward: '', township: '', plotNumber: '', area: '', province: '', zone: '', constituency: '' });
  const [error, setError] = useState('');
  const [mapSelected, setMapSelected] = useState(null);
  const navigate = useNavigate();
  const handleSubmit = async (e) => {
    e.preventDefault(); setError('');
    if (!form.name) { setError('Name required'); return; }
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/sites`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(form) });
      if (res.ok) { navigate('/sites'); } else { setError('Failed'); }
    } catch { setError('Failed'); }
  };
  const handleMapSelect = (data) => {
    setMapSelected(data);
    setForm(prev => ({
      ...prev,
      area: data.area || data.name || '',
      province: data.province || data.name || '',
      ward: data.ward || '',
      zone: data.zone || '',
      constituency: data.constituency || '',
      township: data.township || data.capital || '',
    }));
  };
  return (
    <div className="py-4"><h2>Register Site</h2>{error && <div className="alert alert-danger">{error}</div>}
      <ZambianSiteMap onSelect={handleMapSelect} />
      {mapSelected && <div className="alert alert-success mt-3"><Icon name="map-pin" size={16} /> Map selected <strong>{mapSelected.name || mapSelected.area}</strong> — Province: <strong>{mapSelected.province}</strong>, Ward: <strong>{mapSelected.ward}</strong>, Zone: <strong>{mapSelected.zone}</strong>, Constituency: <strong>{mapSelected.constituency}</strong></div>}
      <form onSubmit={handleSubmit} className="row g-3 mb-4">
        <FormField label="Name" id="site-name" type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <div className="col-md-6"><label className="form-label">Type</label><select className="form-select" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
          <option value="land_parcel">Land Parcel</option><option value="billboard">Billboard</option><option value="kiosk">Kiosk</option><option value="market_stall">Market Stall</option><option value="business_premises">Business Premises</option>
        </select></div>
        <div className="col-12"><label className="form-label">Plot Number</label><input className="form-control" value={form.plotNumber} onChange={e => setForm({ ...form, plotNumber: e.target.value })} /></div>
        <div className="col-md-6"><label className="form-label">Ward</label><input className="form-control" value={form.ward} onChange={e => setForm({ ...form, ward: e.target.value })} /></div>
        <div className="col-md-6"><label className="form-label">Township</label><input className="form-control" value={form.township} onChange={e => setForm({ ...form, township: e.target.value })} /></div>
        <div className="col-md-6"><label className="form-label">Area / Place</label><input className="form-control" value={form.area} onChange={e => setForm({ ...form, area: e.target.value })} /></div>
        <div className="col-md-6"><label className="form-label">Zone</label><input className="form-control" value={form.zone} onChange={e => setForm({ ...form, zone: e.target.value })} /></div>
        <div className="col-md-6"><label className="form-label">Constituency</label><input className="form-control" value={form.constituency} onChange={e => setForm({ ...form, constituency: e.target.value })} /></div>
        <div className="col-12"><button className="btn btn-primary w-100">Register Site</button></div>
      </form>
    </div>
  );
};

const InspectionsList = ({ user }) => {
  const [inspections, setInspections] = useState([]);
  const [loading, setLoading] = useState(true);
  React.useEffect(() => {
    fetch(`${API}/inspections`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }).then(r => r.json()).then(d => { setInspections(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);
  if (loading) return <LoadingState text="Loading inspections…" />;
  return (
    <div className="page-content"><div className="page-header"><div><h2>Inspections</h2><p>{inspections.length} inspections recorded.</p></div>{canAccess(user.role, '/inspections/new') && <Link to="/inspections/new" className="btn btn-primary"><Icon name="plus" size={18} /> New Inspection</Link>}</div>
      {inspections.length === 0 && <EmptyState icon="inspections" title="No inspections yet" description="Schedule a site inspection." actionLabel="New Inspection" actionHref="/inspections/new" />}
      {inspections.length > 0 && <table className="table table-sm"><thead><tr><th>Application</th><th>Inspector</th><th>Status</th><th>Date</th></tr></thead><tbody>{inspections.map((i, ix) => <tr key={i.id}><td>{i.applicationId ? 'App' : '—'}</td><td>{i.inspectorId ? 'Inspector' : '—'}</td><td>{i.status}</td><td>{i.inspectionDate}</td></tr>)}</tbody></table>}
    </div>
  );
};

const InspectionForm = ({ user }) => {
  const [form, setForm] = useState({ inspectionDate: '', photographs: [], boundarySketch: '', findings: '', recommendation: '', conditions: '', validityPeriod: '' });
  const [error, setError] = useState('');
  const [mapSelected, setMapSelected] = useState(null);
  const navigate = useNavigate();
  const handleSubmit = async (e) => {
    e.preventDefault(); setError('');
    if (!form.inspectionDate) { setError('Date required'); return; }
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/inspections`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(form) });
      if (res.ok) { navigate('/inspections'); } else { setError('Failed'); }
    } catch { setError('Failed'); }
  };
  const handleMapSelect = (data) => {
    setMapSelected(data);
  };
  return (
    <div className="py-4"><h2>New Inspection</h2>{error && <div className="alert alert-danger">{error}</div>}
      <ZambianSiteMap onSelect={handleMapSelect} />
      <form onSubmit={handleSubmit} className="row g-3 mb-4">
        <div className="col-md-6"><label className="form-label">Inspection Date</label><input type="date" className="form-control" value={form.inspectionDate} onChange={e => setForm({ ...form, inspectionDate: e.target.value })} required /></div>
        <div className="col-12"><label className="form-label">Findings</label><textarea className="form-control" value={form.findings} onChange={e => setForm({ ...form, findings: e.target.value })} /></div>
        <div className="col-12"><label className="form-label">Recommendation</label><input className="form-control" value={form.recommendation} onChange={e => setForm({ ...form, recommendation: e.target.value })} /></div>
        <div className="col-12"><label className="form-label">Conditions</label><textarea className="form-control" value={form.conditions} onChange={e => setForm({ ...form, conditions: e.target.value })} /></div>
        <div className="col-12"><button className="btn btn-primary w-100">Record Inspection</button></div>
      </form>
    </div>
  );
};

const StagesList = ({ user }) => {
  const [stages, setStages] = useState([]);
  const [loading, setLoading] = useState(true);
  React.useEffect(() => {
    fetch(`${API}/stages`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }).then(r => r.json()).then(d => { setStages(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);
  if (loading) return <LoadingState text="Loading stages…" />;
  return (
    <div className="page-content"><div className="page-header"><div><h2>Stages</h2><p>{stages.length} workflow stages.</p></div>{canAccess(user.role, '/stages/new') && <Link to="/stages/new" className="btn btn-primary"><Icon name="plus" size={18} /> New Stage</Link>}</div>
      {stages.length === 0 && <EmptyState icon="stages" title="No stages yet" description="Add workflow stages." actionLabel="New Stage" actionHref="/stages/new" />}
      {stages.length > 0 && <table className="table table-sm"><thead><tr><th>Application</th><th>Name</th><th>Status</th><th>Assigned</th></tr></thead><tbody>{stages.map((s, ix) => <tr key={s.id}><td>{s.applicationId ? 'App' : '—'}</td><td>{s.name}</td><td>{s.status}</td><td>{s.assignedTo ? 'Staff' : '—'}</td></tr>)}</tbody></table>}
    </div>
  );
};

const StageForm = ({ user }) => {
  const [form, setForm] = useState({ applicationId: '', name: '', description: '', targetDays: '', assignedTo: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const handleSubmit = async (e) => {
    e.preventDefault(); setError('');
    if (!form.applicationId || !form.name) { setError('Required fields missing'); return; }
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/stages`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(form) });
      if (res.ok) { navigate('/stages'); } else { setError('Failed'); }
    } catch { setError('Failed'); }
  };
  return (
    <div className="py-4"><h2>New Stage</h2>{error && <div className="alert alert-danger">{error}</div>}
      <form onSubmit={handleSubmit} className="row g-3 mb-4">
        <div className="col-md-6"><label className="form-label">Application ID</label><input className="form-control" value={form.applicationId} onChange={e => setForm({ ...form, applicationId: e.target.value })} required /></div>
        <div className="col-md-6"><label className="form-label">Name</label><input className="form-control" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required /></div>
        <div className="col-12"><label className="form-label">Description</label><textarea className="form-control" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
        <div className="col-md-6"><label className="form-label">Target Days</label><input type="number" className="form-control" value={form.targetDays} onChange={e => setForm({ ...form, targetDays: e.target.value })} /></div>
        <div className="col-md-6"><label className="form-label">Assigned To</label><input className="form-control" value={form.assignedTo} onChange={e => setForm({ ...form, assignedTo: e.target.value })} /></div>
        <div className="col-12"><button className="btn btn-primary w-100">Save Stage</button></div>
      </form>
    </div>
  );
};

const CaseNotesList = ({ user }) => {
  const [caseNotes, setCaseNotes] = useState([]);
  const [applications, setApplications] = useState([]);
  const [noteForm, setNoteForm] = useState({ applicationId: '', note: '', isInternal: true });
  const [openForm, setOpenForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');

  React.useEffect(() => {
    const load = async () => {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      const [nRes, aRes] = await Promise.all([
        fetch(`${API}/case-notes`, { headers }),
        fetch(`${API}/applications`, { headers }),
      ]);
      const notes = await nRes.json();
      const apps = await aRes.json();
      setCaseNotes(Array.isArray(notes) ? notes : []);
      setApplications(Array.isArray(apps) ? apps : []);
      setLoading(false);
    };
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!noteForm.applicationId || !noteForm.note) { setFormError('Application and note are required'); return; }
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/case-notes`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ applicationId: noteForm.applicationId, note: noteForm.note, isInternal: noteForm.isInternal !== false }) });
      if (res.ok) {
        setOpenForm(false);
        setNoteForm({ applicationId: '', note: '', isInternal: true });
        const d = await fetch(`${API}/case-notes`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json());
        setCaseNotes(Array.isArray(d) ? d : []);
      } else { setError('Failed to add note'); }
    } catch { setError('Failed to add note'); }
  };

  const appLabel = (id) => { const a = applications.find(x => String(x.id) === String(id)); return a ? a.referenceNumber : '—'; };

  if (loading) return <LoadingState text="Loading case notes…" />;
  return (
    <div className="page-content">
      <div className="page-header"><div><h2>Internal Case Notes</h2><p>Staff internal comments. Not visible to applicants.</p></div>
        <button className="btn btn-primary" onClick={() => { setFormError(''); setOpenForm(true); }}><Icon name="plus" size={18} /> Add Note</button>
      </div>

      {openForm && (
        <div className="card mb-4">
          <div className="card-body">
            <h5>Add Case Note</h5>
            {formError && <div className="alert alert-danger">{formError}</div>}
            <form onSubmit={handleSubmit} className="row g-3">
              <div className="col-md-6"><label className="form-label">Application</label><select className="form-select" value={noteForm.applicationId} onChange={e => setNoteForm({ ...noteForm, applicationId: e.target.value })} required>
                <option value="">Select an application</option>
                {applications.map((a) => <option key={a.id} value={a.id}>{a.referenceNumber} — {a.permitType || 'Permit'}</option>)}
              </select></div>
              <div className="col-md-6"><label className="form-label">Internal?</label><select className="form-select" value={noteForm.isInternal} onChange={e => setNoteForm({ ...noteForm, isInternal: e.target.value === 'true' })}>
                <option value="true">Yes (staff only)</option><option value="false">No (applicant visible)</option>
              </select></div>
              <div className="col-12"><label className="form-label">Note</label><textarea className="form-control" value={noteForm.note} onChange={e => setNoteForm({ ...noteForm, note: e.target.value })} rows={3} required /></div>
              <div className="col-12"><button className="btn btn-primary w-100" type="submit">Add Note</button></div>
            </form>
          </div>
        </div>
      )}

      {caseNotes.length === 0 && <EmptyState icon="notes" title="No case notes yet" description="Add internal notes." actionLabel="Add Note" />}
      {caseNotes.length > 0 && <table className="table table-sm"><thead><tr><th>Application</th><th>Note</th><th>Author</th><th>Internal</th><th>Date</th></tr></thead><tbody>{caseNotes.map((c, ix) => <tr key={c.id}><td>{appLabel(c.applicationId)}</td><td>{c.note.substring(0,60)}...</td><td>{c.author?.fullName || 'Staff'}</td><td><span className={`badge ${c.isInternal ? 'bg-danger' : 'bg-info'}`}>{c.isInternal ? 'Internal' : 'Public'}</span></td><td>{new Date(c.createdAt).toLocaleDateString()}</td></tr>)}</tbody></table>}
    </div>
  );
};

const CommitteesList = ({ user }) => {
  const [committees, setCommittees] = useState([]);
  const [loading, setLoading] = useState(true);
  React.useEffect(() => {
    fetch(`${API}/committees`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }).then(r => r.json()).then(d => { setCommittees(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);
  if (loading) return <LoadingState text="Loading committees…" />;
  return (
    <div className="page-content"><div className="page-header"><div><h2>Committees</h2><p>{committees.length} committees scheduled.</p></div>{canAccess(user.role, '/committees/new') && <Link to="/committees/new" className="btn btn-primary"><Icon name="plus" size={18} /> New Committee</Link>}</div>
      {committees.length === 0 && <EmptyState icon="committees" title="No committees yet" description="Schedule a committee meeting." actionLabel="New Committee" />}
      {committees.length > 0 && <table className="table table-sm"><thead><tr><th>Name</th><th>Type</th><th>Status</th><th>Meeting Date</th></tr></thead><tbody>{committees.map((c, ix) => <tr key={c.id}><td>{c.name}</td><td>{c.type}</td><td>{c.status}</td><td>{c.meetingDate}</td></tr>)}</tbody></table>}
    </div>
  );
};

const FeeSchedulesList = ({ user }) => {
  const [feeSchedules, setFeeSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  React.useEffect(() => {
    fetch(`${API}/fee-schedules`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }).then(r => r.json()).then(d => { setFeeSchedules(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);
  if (loading) return <LoadingState text="Loading fee schedules…" />;
  return (
    <div className="page-content"><div className="page-header"><div><h2>Fee Schedules</h2><p>Fees in kwacha.</p></div>{canAccess(user.role, '/fee-schedules/new') && <Link to="/fee-schedules/new" className="btn btn-primary"><Icon name="plus" size={18} /> Add Fee Schedule</Link>}</div>
      {feeSchedules.length === 0 && <EmptyState icon="fees" title="No fee schedules yet" description="Add fee schedules." actionLabel="Add Fee Schedule" actionHref="/fee-schedules/new" />}
      {feeSchedules.length > 0 && <table className="table table-sm"><thead><tr><th>Type</th><th>Category</th><th>Amount</th><th>Active</th></tr></thead><tbody>{feeSchedules.map((f, ix) => <tr key={f.id}><td>{f.applicationType}</td><td>{f.category}</td><td>{f.feeAmount} kwacha</td><td><span className={`badge ${f.isActive ? 'bg-success' : 'bg-secondary'}`}>{f.isActive ? 'Active' : 'Inactive'}</span></td></tr>)}</tbody></table>}
    </div>
  );
};

const FeeScheduleForm = ({ user }) => {
  const [form, setForm] = useState({ applicationType: '', category: '', feeAmount: '', currency: 'kwacha', description: '', isActive: true });
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const handleSubmit = async (e) => {
    e.preventDefault(); setError('');
    if (!form.applicationType || !form.feeAmount) { setError('Required fields missing'); return; }
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/fee-schedules`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(form) });
      if (res.ok) { navigate('/fee-schedules'); } else { setError('Failed'); }
    } catch { setError('Failed'); }
  };
  return (
    <div className="py-4"><h2>Add Fee Schedule</h2>{error && <div className="alert alert-danger">{error}</div>}
      <form onSubmit={handleSubmit} className="row g-3 mb-4">
        <FormField label="Application Type" id="fee-type" type="text" value={form.applicationType} onChange={(e) => setForm({ ...form, applicationType: e.target.value })} required />
        <div className="col-md-6"><label className="form-label">Category</label><input className="form-control" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} /></div>
        <FormField label="Fee Amount" id="fee-amount" type="number" step="0.01" value={form.feeAmount} onChange={(e) => setForm({ ...form, feeAmount: e.target.value })} required />
        <div className="col-md-6"><label className="form-label">Currency</label><input className="form-control" value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })} /></div>
        <div className="col-12"><label className="form-label">Description</label><textarea className="form-control" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
        <div className="col-12"><label className="form-check"><input className="form-check-input" type="checkbox" checked={form.isActive} onChange={e => setForm({ ...form, isActive: e.target.checked })} /> Active</label></div>
        <div className="col-12"><button className="btn btn-primary w-100">Save Fee Schedule</button></div>
      </form>
    </div>
  );
};

const DocumentsList = ({ user }) => {
  const [documents, setDocuments] = useState([]);
  const [applications, setApplications] = useState([]);
  const [docForm, setDocForm] = useState({ name: '', type: '', url: '', relatedTo: 'application', relatedId: '' });
  const [openForm, setOpenForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');

  React.useEffect(() => {
    const loadDocs = async () => {
      const token = localStorage.getItem('token');
      const [dRes, aRes] = await Promise.all([
        fetch(`${API}/documents`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API}/applications`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      const docs = await dRes.json();
      const apps = await aRes.json();
      let allDocs = Array.isArray(docs) ? docs : [];
      // Applicant sees only their own documents (for re-upload)
      if (user.role === 'applicant') {
        const appIds = (Array.isArray(apps) ? apps : []).filter(a => a.createdBy === user.id).map(a => a.id);
        allDocs = allDocs.filter(d => appIds.includes(d.relatedId));
      }
      setDocuments(allDocs);
      setApplications(Array.isArray(apps) ? apps : []);
      setLoading(false);
    };
    loadDocs();
  }, []);

  const handleDocSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!docForm.name || !docForm.url || !docForm.relatedId) { setFormError('Name, URL and application are required'); return; }
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/documents`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(docForm) });
      if (res.ok) {
        setOpenForm(false);
        setDocForm({ name: '', type: '', url: '', relatedTo: 'application', relatedId: '' });
        const d = await fetch(`${API}/documents`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json());
        setDocuments(Array.isArray(d) ? d : []);
      } else { setError('Failed to attach document'); }
    } catch { setError('Failed to attach document'); }
  };

  const appMissingDocs = applications.filter(a => !(a.documents || []).length);

  if (loading) return <LoadingState text="Loading documents…" />;

  const isStaff = ['clerk', 'planner', 'director'].includes(user.role);

  return (
    <div className="page-content">
      <div className="page-header"><div><h2>{user.role === 'applicant' ? 'My Documents' : 'Documents'}</h2><p>{user.role === 'applicant' ? 'Your uploaded documents — re-upload any that need correction.' : documents.length + ' documents on record.'}</p></div>
      {isStaff && (
        <button className="btn btn-primary" onClick={() => { setFormError(''); setOpenForm(true); }}><Icon name="plus" size={18} /> Add Document</button>
      )}
      </div>

      {isStaff && (
        <div className="card mb-4">
          <div className="card-body">
            <h5>Attach Document to Application</h5>
            <p className="text-muted small mb-3">Select an applicant/application and attach a supporting document.</p>
            {error && <div className="alert alert-danger">{error}</div>}
            {formError && <div className="alert alert-danger">{formError}</div>}
            <form onSubmit={handleDocSubmit} className="row g-3">
              <div className="col-md-6"><label className="form-label">Applicant / Application</label><select className="form-select" value={docForm.relatedId} onChange={(e) => {
                const id = e.target.value;
                const app = applications.find(a => String(a.id) === id);
                setDocForm({ ...docForm, relatedId: id, relatedTo: 'application', name: app ? `Supporting Document - ${app.referenceNumber}` : '', type: 'other' });
              }} required>
                <option value="">Select an application</option>
                {applications.map((a) => <option key={a.id} value={a.id}>{a.referenceNumber} — {a.permitType || 'Permit'} ({a.applicant?.fullName || 'Applicant'})</option>)}
              </select></div>
              <div className="col-md-6"><label className="form-label">Document Type</label><select className="form-select" value={docForm.type} onChange={e => setDocForm({ ...docForm, type: e.target.value })}>
                <option value="nrc">NRC</option><option value="title_deed">Title Deed</option><option value="site_plan">Site Plan</option><option value="pacra">PACRA Certificate</option><option value="other">Other</option>
              </select></div>
              <div className="col-12"><label className="form-label">Document Name</label><input className="form-control" value={docForm.name} onChange={e => setDocForm({ ...docForm, name: e.target.value })} required /></div>
              <div className="col-12"><label className="form-label">URL / File Path</label><input className="form-control" value={docForm.url} onChange={e => setDocForm({ ...docForm, url: e.target.value })} required placeholder="e.g. uploads/doc.pdf" /></div>
              <div className="col-12"><button className="btn btn-primary w-100" type="submit">Attach Document</button></div>
            </form>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-body p-0">
          <table className="table table-sm mb-0">
            <thead><tr><th>Name</th><th>Type</th><th>Related</th><th>Uploaded</th>{user.role === 'applicant' && <th>Action</th>}</tr></thead>
            <tbody>
              {documents.length === 0 && <tr><td colSpan={user.role === 'applicant' ? 5 : 4} className="table-empty">No documents yet.</td></tr>}
              {documents.map((d, ix) => {
                const app = applications.find(a => String(a.id) === String(d.relatedId));
                return (
                  <tr key={d.id}>
                    <td>{d.name}</td>
                    <td>{d.type}</td>
                    <td>{app ? `${app.referenceNumber} — ${app.applicant?.fullName || 'Applicant'}` : d.relatedTo + ':' + d.relatedId}</td>
                    <td>{new Date(d.uploadedAt).toLocaleDateString()}</td>
                    {user.role === 'applicant' && (
                      <td><button className="btn btn-sm btn-outline-social" onClick={() => { /* re-upload flow */ }}>Re-upload</button></td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const DocumentForm = ({ user }) => {
  const [form, setForm] = useState({ name: '', type: '', url: '', relatedTo: 'application', relatedId: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const handleSubmit = async (e) => {
    e.preventDefault(); setError('');
    if (!form.name || !form.url) { setError('Required fields missing'); return; }
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/documents`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(form) });
      if (res.ok) { navigate('/documents'); } else { setError('Failed'); }
    } catch { setError('Failed'); }
  };
  return (
    <div className="py-4"><h2>Upload Document</h2>{error && <div className="alert alert-danger">{error}</div>}
      <form onSubmit={handleSubmit} className="row g-3 mb-4">
        <FormField label="Name" id="doc-name" type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <div className="col-md-6"><label className="form-label">Type</label><select className="form-select" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
          <option value="nrc">NRC</option><option value="title_deed">Title Deed</option><option value="site_plan">Site Plan</option><option value="pacra">PACRA Certificate</option><option value="other">Other</option>
        </select></div>
        <FormField label="URL" id="doc-url" type="text" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} required />
        <div className="col-md-6"><label className="form-label">Related To</label><select className="form-select" value={form.relatedTo} onChange={e => setForm({ ...form, relatedTo: e.target.value })}>
          <option value="application">Application</option><option value="permit">Permit</option>
        </select></div>
        <div className="col-md-6"><label className="form-label">Related ID</label><input className="form-control" value={form.relatedId} onChange={e => setForm({ ...form, relatedId: e.target.value })} /></div>
        <div className="col-12"><button className="btn btn-primary w-100">Upload Document</button></div>
      </form>
    </div>
  );
};

// ============================================================================
// Permits
// ============================================================================
const PermitsPage = ({ user }) => {
  const [permits, setPermits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ permitNumber: '', type: '', category: '', status: 'active', expiryDate: '', siteId: '', applicantId: '', applicationId: '' });
  const [saving, setSaving] = useState(false);
  const [applicantsList, setApplicantsList] = useState([]);
  const [applicationsList, setApplicationsList] = useState([]);

  const load = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/permits`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setPermits(Array.isArray(data) ? data : []);
    } catch { setMsg('Failed to load permits'); } finally { setLoading(false); }
  };

  const loadOptions = async () => {
    const token = localStorage.getItem('token');
    const headers = { Authorization: `Bearer ${token}` };
    const [aRes, sRes] = await Promise.all([
      fetch(`${API}/applicants`, { headers }),
      fetch(`${API}/applications`, { headers }),
    ]);
    if (aRes.ok) { const d = await aRes.json(); setApplicantsList(Array.isArray(d) ? d.filter(x => x && x.id) : []); }
    if (sRes.ok) { const d = await sRes.json(); setApplicationsList(Array.isArray(d) ? d.filter(x => x && x.id) : []); }
  };

  React.useEffect(() => { load(); loadOptions(); }, []);

  const canCreate = canAccess(user.role, '/permits/new');
  const isApplicant = user.role === 'applicant';

  const update = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleCreate = async (event) => {
    event.preventDefault();
    setSaving(true); setMsg('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/permits`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ permitNumber: form.permitNumber, type: form.type, category: form.category, status: form.status, expiryDate: form.expiryDate || null, siteId: form.siteId || null, applicantId: form.applicantId || null, applicationId: form.applicationId || null }),
      });
      if (!res.ok) throw new Error('Failed to create permit');
      setShowModal(false);
      setForm({ permitNumber: '', type: '', category: '', status: 'active', expiryDate: '', siteId: '', applicantId: '', applicationId: '' });
      setMsg('Permit created successfully');
      load();
    } catch { setMsg('Failed to create permit'); } finally { setSaving(false); }
  };

  return (
    <div className="page-content">
      {msg && <div className={`alert alert-social ${msg.includes('Failed') ? 'alert-danger' : 'alert-info'}`}>{msg}</div>}
      <div className="page-header">
        <div><h2>{isApplicant ? 'My Permits' : 'All Permits'}</h2><p>{permits.length} permit{permits.length === 1 ? '' : 's'} on record.</p></div>
        {canCreate && <button type="button" className="btn btn-primary" onClick={() => setShowModal(true)}><Icon name="plus" size={18} /> New Permit</button>}
      </div>
      {loading ? <LoadingState text="Loading permits…" /> : (
        <section className="panel">
          <div className="table-wrap">
            <table className="table app-table">
              <thead><tr><th>Permit Number</th><th>Type / Category</th><th>Status</th><th>Expiry</th><th>Signed By</th><th className="actions-col">Action</th></tr></thead>
              <tbody>
                {permits.length === 0 && <tr><td colSpan="6"><EmptyState icon="permits" title="No permits yet" description="Create your first permit." /></td></tr>}
                {permits.map((permit) => (
                  <tr key={permit.id}><td><Link className="table-link" to={`/permits/number/${permit.permitNumber}`}>{permit.permitNumber || '—'}</Link></td>
                    <td><strong>{permit.type || '—'}</strong><small className="table-subtext">{permit.category || 'General'}</small></td>
                    <td><span className={`badge ${permit.status === 'active' ? 'bg-success' : 'bg-danger'}`}>{permit.status}</span></td>
                    <td>{permit.expiryDate || '—'}</td><td>{permit.signer?.fullName || '—'}</td>
                    <td className="actions-col"><Link className="btn btn-sm btn-outline-social" to={`/permits/number/${permit.permitNumber}`}>Open</Link></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {canCreate && (
        <div className="modal" style={{ display: showModal ? 'block' : 'none', position: 'fixed', inset: 0, zIndex: 1060, background: 'rgba(43,26,32,0.45)' }} onClick={() => setShowModal(false)}>
          <div className="modal-dialog" style={{ position: 'absolute', top: '10%', left: '50%', transform: 'translateX(-50%)', width: 'min(600px, 92%)', background: '#fff', borderRadius: '20px', padding: '24px', boxShadow: 'var(--shadow-lg)', border: '1px solid var(--border)' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>New Permit</h3>
            <form onSubmit={handleCreate} className="row g-3">
              <div className="col-md-6"><label className="form-label">Permit number</label><input className="form-control" value={form.permitNumber} onChange={update('permitNumber')} placeholder="e.g. PMT-2026-001" required /></div>
              <div className="col-md-6"><label className="form-label">Status</label><select className="form-select" value={form.status} onChange={update('status')}>
                <option value="active">Active</option><option value="expired">Expired</option><option value="suspended">Suspended</option>
              </select></div>
              <div className="col-md-6"><label className="form-label">Type</label><input className="form-control" value={form.type} onChange={update('type')} required /></div>
              <div className="col-md-6"><label className="form-label">Category</label><input className="form-control" value={form.category} onChange={update('category')} required /></div>
              <div className="col-md-6"><label className="form-label">Expiry date</label><input type="date" className="form-control" value={form.expiryDate} onChange={update('expiryDate')} required /></div>
              <div className="col-md-6"><label className="form-label">Application</label><select className="form-select" value={form.applicationId} onChange={update('applicationId')}>
                <option value="">Not linked</option>{applicationsList.map((app) => (<option key={app.id} value={app.id}>{app.referenceNumber}</option>))}
              </select></div>
              <div className="col-md-6"><label className="form-label">Applicant</label><select className="form-select" value={form.applicantId} onChange={update('applicantId')}>
                <option value="">Select applicant</option>{applicantsList.map((a) => (<option key={a.id} value={a.id}>{a.fullName}</option>))}
              </select></div>
              <div className="col-12" style={{ marginTop: 8 }}>
                <button type="button" className="btn btn-outline-social" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Creating…' : 'Create Permit'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const PermitDetail = ({ user }) => {
  const { permitNumber } = useParams();
  const [permit, setPermit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  React.useEffect(() => {
    fetch(`${API}/permits/number/${permitNumber}`).then(r => {
      if (!r.ok) { setError('Not found'); setLoading(false); return; }
      return r.json();
    }).then(d => { setPermit(d); setLoading(false); }).catch(() => { setError('Failed'); setLoading(false); });
  }, [permitNumber]);

  if (loading) return <LoadingState text="Loading permit…" />;
  if (error) return <ErrorState title="Not found" message={error} backLabel="Back" backHref="/permits" />;
  if (!permit) return <div className="py-4">Not found</div>;

  const canDownload = user.role === 'applicant' ? permit.status === 'active' && permit.applicantId === user.id : true;

  return (
    <div className="page-content">
      <div className="page-header"><div><h2>Permit {permit.permitNumber}</h2><p>{permit.type} · {permit.category}</p></div><Link to="/permits" className="btn btn-outline-social">Back</Link></div>
      <div className="row g-4">
        <div className="col-md-6">
          <div className="card"><div className="card-body"><h5>Permit Details</h5>
            <p><strong>Permit #:</strong> {permit.permitNumber}</p><p><strong>Type:</strong> {permit.type}</p><p><strong>Category:</strong> {permit.category}</p>
            <p><strong>Issue Date:</strong> {permit.issueDate}</p><p><strong>Expiry Date:</strong> {permit.expiryDate}</p>
            <p><strong>Status:</strong> <span className={`badge ${permit.status === 'active' ? 'bg-success' : 'bg-danger'}`}>{permit.status}</span></p>
            <p><strong>Signed By:</strong> {permit.signer?.fullName || 'Not signed'}</p><p><strong>QR Code:</strong> {permit.qrCodeUrl || 'Not generated'}</p>
          </div></div>
        </div>
        <div className="col-md-6">
          <div className="card"><div className="card-body"><h5>Actions</h5>
            {canDownload && <button className="btn btn-primary w-100 mb-2"><Icon name="download" size={18} /> Download Permit</button>}
            {!canDownload && <div className="alert alert-warning w-100">Permit not approved for download.</div>}
          </div></div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Payments
// ============================================================================
const PaymentsPage = ({ user }) => {
  return (
    <div className="page-content">
      <div className="page-header"><div><h2>Payments</h2><p>All applications are flagged as paid until the full payment system is implemented.</p></div></div>
      <div className="alert alert-info"><Icon name="info" size={18} /><strong>Note:</strong> Payment processing is not yet fully implemented. Every application is automatically marked as <strong>Paid</strong>.</div>
    </div>
  );
};

// ============================================================================
// Search
// ============================================================================
const SearchPage = ({ user }) => {
  const [params] = React.useState(new URLSearchParams(window.location.search));
  const query = (params.get('q') || '').trim();
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [permits, setPermits] = useState([]);
  const [loading, setLoading] = useState(Boolean(query));
  const [error, setError] = useState('');

  const matches = (values, q) => values.filter(v => v != null && String(v).toLowerCase().includes(q)).length > 0;

  React.useEffect(() => {
    if (!query) { setApplications([]); setPermits([]); setLoading(false); setError(''); return; }
    let active = true;
    const token = localStorage.getItem('token');
    setLoading(true); setError('');
    Promise.all([
      fetch(`${API}/applications/search?q=${encodeURIComponent(query)}`, { headers: { Authorization: `Bearer ${token}` } }),
      fetch(`${API}/permits`, { headers: { Authorization: `Bearer ${token}` } }),
    ]).then(([appRes, permitRes]) => {
      if (!appRes.ok || !permitRes.ok) throw new Error('Failed to search');
      return Promise.all([appRes.json(), permitRes.json()]);
    }).then(([apps, prmts]) => {
      if (!active) return;
      let allApps = Array.isArray(apps) ? apps : [];
      let allPermits = Array.isArray(prmts) ? prmts : [];
      if (user.role === 'applicant') {
        allApps = allApps.filter(a => a.createdBy === user.id);
        allPermits = allPermits.filter(p => p.applicantId === user.id);
      }
      setApplications(allApps); setPermits(allPermits);
    }).catch(err => { if (active) setError(err.message || 'Failed'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [query, user.role, user.id]);

  const q = query.toLowerCase();
  const appResults = applications.filter((app) => matches([app.referenceNumber, app.category, app.permitType, app.status, app.description], q));
  const permitResults = permits.filter((permit) => matches([permit.permitNumber, permit.type, permit.category, permit.status, permit.expiryDate], q));
  const totalResults = appResults.length + permitResults.length;

  const suggestions = ['applications', 'permits', 'approved', 'under review', 'site inspection', 'committee', 'rejected'];

  return (
    <div className="page-content"><h2>Search</h2><p style={{ color: 'var(--muted)' }}>Search by reference number, NRC, plot number, type or status.</p>
      <form className="panel search-panel" onSubmit={(event) => { event.preventDefault(); const v = new FormData(event.currentTarget).get('q'); navigate(v && String(v).trim() ? `/search?q=${encodeURIComponent(String(v).trim())}` : '/search'); }}>
        <div className="search-panel-icon"><Icon name="search" size={22} /></div>
        <input name="q" type="search" key={query} defaultValue={query} placeholder="Search by reference, NRC, plot, type, status…" aria-label="Search" />
        <button type="submit" className="btn btn-primary">Search</button>
      </form>
      {error && <div className="alert alert-social alert-danger"><Icon name="alert" size={18} /> {error}</div>}
      {!query ? (
        <section className="panel"><EmptyState icon="search" title="Start with a reference or keyword" description="Try a reference number, NRC, plot number, or status." actionLabel="Browse applications" actionHref="/applications">
          <div className="quick-suggestions">{suggestions.map((term) => <button key={term} type="button" className="chip" onClick={() => navigate(`/search?q=${encodeURIComponent(term)}`)}>{term}</button>)}</div>
        </EmptyState></section>
      ) : loading ? <LoadingState text="Searching…" /> : totalResults === 0 ? <NoSearchResults query={query} suggestions={suggestions} onSuggest={(term) => navigate(`/search?q=${encodeURIComponent(term)}`)} onNewSearch={() => navigate('/search')} /> : (
        <>
          <div className="result-summary"><span>{appResults.length} application{appResults.length === 1 ? '' : 's'}</span><span>{permitResults.length} permit{permitResults.length === 1 ? '' : 's'}</span></div>
          <section className="panel"><div className="panel-header"><div><h2>Applications</h2><p>{appResults.length} matching</p></div></div><div className="table-wrap"><table className="table app-table"><thead><tr><th>Reference</th><th>Type</th><th>Status</th><th className="actions-col">Action</th></tr></thead><tbody>{appResults.length === 0 && <tr><td colSpan="4" className="table-empty">No applications match.</td></tr>}{appResults.map((app) => <tr key={app.id}><td>{app.referenceNumber}</td><td>{app.permitType}</td><td><span className="badge bg-secondary">{app.status}</span></td><td className="actions-col"><Link className="btn btn-sm btn-outline-social" to={`/applications/${app.id}`}>Open</Link></td></tr>)}</tbody></table></div></section>
          <section className="panel"><div className="panel-header"><div><h2>Permits</h2><p>{permitResults.length} matching</p></div></div><div className="table-wrap"><table className="table app-table"><thead><tr><th>Permit</th><th>Type</th><th>Status</th><th>Expiry</th><th className="actions-col">Action</th></tr></thead><tbody>{permitResults.length === 0 && <tr><td colSpan="5" className="table-empty">No permits match.</td></tr>}{permitResults.map((permit) => <tr key={permit.id}><td>{permit.permitNumber}</td><td>{permit.type}</td><td><span className="badge bg-secondary">{permit.status}</span></td><td>{permit.expiryDate}</td><td className="actions-col"><Link className="btn btn-sm btn-outline-social" to={`/permits/number/${permit.permitNumber}`}>Open</Link></td></tr>)}</tbody></table></div></section>
        </>
      )}
    </div>
  );
};

// ============================================================================
// Audit Logs
// ============================================================================
const AuditLogsPage = ({ user }) => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  React.useEffect(() => {
    fetch(`${API}/audit-logs`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }).then(r => r.json()).then(d => { setLogs(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);
  if (loading) return <LoadingState text="Loading audit logs…" />;
  return (
    <div className="page-content"><div className="page-header"><div><h2>Audit Logs</h2><p>{logs.length} audit events recorded.</p></div></div>
      {logs.length === 0 && <EmptyState icon="alert" title="No audit logs yet" description="Audit events will appear here." />}
      {logs.length > 0 && <table className="table table-sm"><thead><tr><th>Action</th><th>Entity</th><th>Entity ID</th><th>Staff</th><th>Date</th></tr></thead><tbody>{logs.map((l, ix) => <tr key={l.id}><td>{l.action}</td><td>{l.entity}</td><td>{l.entityId || '—'}</td><td>{l.applicantId ? 'Staff' : '—'}</td><td>{new Date(l.createdAt).toLocaleString()}</td></tr>)}</tbody></table>}
    </div>
  );
};

// ============================================================================
// NotFound
// ============================================================================
const NotFound = ({ user }) => (
  <div className="page-content" style={{ marginTop: '10vh' }}>
    <ErrorState title="Page not found" message="The page you are looking for does not exist." fix="Return to your dashboard or use search." backLabel="Back to dashboard" backHref={ROLE_DASHBOARD_PATH[user.role] || '/'} />
  </div>
);

export default App;
