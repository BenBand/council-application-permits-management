import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Routes, Route, Navigate, Link, useNavigate, useParams } from 'react-router-dom';
import { Shell } from './components/Shell';
import { Icon } from './components/ui';
import {
  EmptyState,
  LoadingState,
  ErrorState,
  OfflineBanner,
  NoSearchResults,
  PermissionDenied,
  SessionExpired,
  FormField,
  FormErrorBanner,
} from './components/ux';
import { API } from './api';
import { useOnlineStatus, useNetworkStatus } from './hooks/useNetworkStatus';
import { canAccess } from './lib/roleAccess';
import NewDashboardPage from './pages/DashboardPage';
import NewAuthPage from './pages/AuthPage';
import NewPermitsPage from './pages/PermitsPage';
import NewPaymentsPage from './pages/PaymentsPage';
import NewSearchPage from './pages/SearchPage';

const SessionContext = createContext(null);

export const useSession = () => {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used within a SessionProvider');
  return ctx;
};

// Route guard: renders children only if the user's role can access the path,
// otherwise shows a PermissionDenied state explaining the mismatch.
const RouteGuard = ({ allowedRoles, children }) => {
  const { user } = useSession();
  if (!user) return null;
  if (allowedRoles === null || canAccess(user.role, window.location.pathname)) {
    return children;
  }
  return (
    <PermissionDenied
      required={allowedRoles.join(' or ')}
      current={user.role}
      backLabel="Back to dashboard"
      backHref="/"
    />
  );
};

const App = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [unsavedWork, setUnsavedWork] = useState(null);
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
          setSessionExpired(true);
          setLoading(false);
          return;
        }
        setUser({ id: payload.id, email: payload.email, role: payload.role });
      } catch {
        localStorage.removeItem('token');
      }
    }
    setLoading(false);
  }, []);

  const dismissOffline = useCallback(() => setOfflineBanner(null), []);
  const reconnect = useCallback(() => {
    setOfflineBanner({ type: 'reconnecting' });
    window.location.reload();
  }, []);

  useEffect(() => {
    if (!isOnline && !offlineBanner) {
      setOfflineBanner({ type: 'offline' });
    } else if (isOnline && offlineBanner && offlineBanner.type === 'offline') {
      setOfflineBanner(null);
    }
  }, [isOnline, offlineBanner]);

  useEffect(() => {
    let current = 0;
    let timer;
    const tick = () => {
      current = Math.min(current + 4, isSlow ? 85 : 70);
      setProgressPercent(current);
    };
    if (isSlow) {
      timer = setInterval(tick, 250);
    }
    return () => clearInterval(timer);
  }, [isSlow]);

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setSessionExpired(false);
    setUnsavedWork(null);
    navigate('/login', { replace: true });
  };

  const handleSessionSave = () => {
    setSessionExpired(false);
    navigate('/login', { replace: true });
  };

  const handleSessionDiscard = () => {
    setUnsavedWork(null);
    setSessionExpired(false);
    navigate('/login', { replace: true });
  };

  const sessionValue = {
    user, setUser, sessionExpired, setSessionExpired, unsavedWork, setUnsavedWork, logout,
  };

  if (loading) {
    return (
      <div className="app-splash" role="status" aria-live="polite">
        <span className="spinner" />
        <span className="sr-only">Loading dashboard…</span>
      </div>
    );
  }

  if (sessionExpired) {
    return (
      <SessionContext.Provider value={sessionValue}>
        <div className="page-content" style={{ paddingTop: '14vh' }}>
          <SessionExpired
            unsavedData={!!unsavedWork}
            onSaveAndExit={handleSessionSave}
            onDiscardAndExit={handleSessionDiscard}
          />
        </div>
      </SessionContext.Provider>
    );
  }

  return (
    <SessionContext.Provider value={sessionValue}>
      {!isOnline && <OfflineBanner onDismiss={dismissOffline} onReconnect={reconnect} />}
      {isSlow && (
        <div className="progress-container" style={{ position: 'fixed', top: 'var(--topbar-height)', left: 0, right: 0, zIndex: 1065, marginTop: 0 }}>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>
      )}
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <NewAuthPage mode="login" setUser={setUser} />} />
        <Route path="/register" element={user ? <Navigate to="/" replace /> : <NewAuthPage mode="register" setUser={setUser} />} />

        <Route element={user ? <Shell user={user} onLogout={logout} /> : <Navigate to="/login" replace />}>
          <Route path="/" element={<NewDashboardPage />} />

          <Route path="/applicants" element={<ApplicantsList />} />
          <Route
            path="/applicants/new"
            element={<RouteGuard allowedRoles={['clerk', 'director']}><ApplicantForm /></RouteGuard>}
          />

          <Route path="/sites" element={<SitesList />} />
          <Route
            path="/sites/new"
            element={<RouteGuard allowedRoles={['surveyor', 'director']}><SiteForm /></RouteGuard>}
          />

          <Route
            path="/inspections"
            element={<RouteGuard allowedRoles={['inspector', 'surveyor', 'director', 'auditor']}><InspectionsList /></RouteGuard>}
          />
          <Route
            path="/inspections/new"
            element={<RouteGuard allowedRoles={['inspector', 'surveyor', 'director']}><InspectionForm /></RouteGuard>}
          />

          <Route
            path="/stages"
            element={<RouteGuard allowedRoles={['planner', 'director', 'auditor']}><StagesList /></RouteGuard>}
          />
          <Route
            path="/stages/new"
            element={<RouteGuard allowedRoles={['planner', 'director']}><StageForm /></RouteGuard>}
          />

          <Route
            path="/case-notes"
            element={<RouteGuard allowedRoles={['committee_secretary', 'planner', 'director', 'auditor']}><CaseNotesList /></RouteGuard>}
          />
          <Route
            path="/committees"
            element={<RouteGuard allowedRoles={['committee_secretary', 'director', 'auditor']}><CommitteesList /></RouteGuard>}
          />

          <Route path="/fee-schedules" element={<FeeSchedulesList />} />
          <Route
            path="/fee-schedules/new"
            element={<RouteGuard allowedRoles={['director']}><FeeScheduleForm /></RouteGuard>}
          />

          <Route path="/documents" element={<DocumentsList />} />
          <Route
            path="/documents/new"
            element={<RouteGuard allowedRoles={['clerk', 'director']}><DocumentForm /></RouteGuard>}
          />

          <Route path="/applications" element={<ApplicationsList />} />
          <Route
            path="/applications/new"
            element={<RouteGuard allowedRoles={['clerk', 'director']}><ApplicationForm /></RouteGuard>}
          />

          <Route path="/permits" element={<NewPermitsPage />} />
          <Route path="/payments" element={<NewPaymentsPage />} />
          <Route path="/search" element={<NewSearchPage />} />

          <Route path="/applications/reference/:referenceNumber" element={<ApplicationDetail />} />
          <Route path="/permits/number/:permitNumber" element={<PermitDetail />} />

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </SessionContext.Provider>
  );
};

// ============================================================================
// Auth (login/register) — field-level validation (feature 9)
// ============================================================================
const AuthPage = ({ mode = 'login' }) => {
  const { setUser, sessionExpired, setSessionExpired } = useSession();
  const isRegister = mode === 'register';
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'clerk' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const validate = () => {
    const next = {};
    if (!isRegister) {
      if (!form.email) next.email = 'Email is required';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid email address';
      if (!form.password) next.password = 'Password is required';
      else if (form.password.length < 6) next.password = 'Password must be at least 6 characters';
    } else {
      if (!form.name) next.name = 'Full name is required';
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
    if (!validate()) return;
    try {
      const res = await fetch(`${API}/auth/${isRegister ? 'register' : 'login'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isRegister
            ? { name: form.name, email: form.email, password: form.password, role: form.role }
            : { email: form.email, password: form.password },
        ),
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
      navigate('/');
    } catch (err) {
      setError(`${isRegister ? 'Registration' : 'Login'} failed. Check your connection and try again.`);
    }
  };

  const roles = [
    'clerk', 'planner', 'surveyor', 'inspector', 'committee_secretary', 'director', 'auditor',
  ];
  const roleLabels = {
    clerk: 'Clerk', planner: 'Planner', surveyor: 'Surveyor', inspector: 'Inspector',
    committee_secretary: 'Committee Secretary', director: 'Director', auditor: 'Auditor',
  };

  return (
    <div className="d-flex align-items-center justify-content-center min-vh-100">
      <div className="card p-4" style={{ width: '100%', maxWidth: 420 }}>
        <h3 className="text-center mb-4">{isRegister ? 'Create your account' : 'Login'}</h3>
        {error && (
          <div className="alert alert-social alert-danger" role="alert">
            <Icon name="alert" size={18} />
            {error}
          </div>
        )}
        <FormErrorBanner message="Please fix the fields marked below." onDismiss={() => setError('')} />
        <form onSubmit={handleSubmit}>
          {isRegister && (
            <FormField label="Full name" id="reg-name" type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={fieldErrors.name} required placeholder="e.g. Jane Ng'wana" />
          )}
          <FormField label="Email address" id="reg-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={fieldErrors.email} required placeholder="you@council.gov" />
          <FormField label="Password" id="reg-password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={fieldErrors.password} required placeholder="••••••" />
          {isRegister && (
            <div className="form-group">
              <label className="form-label">Role</label>
              <select className="form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                {roles.map((r) => (
                  <option key={r} value={r}>{roleLabels[r]}</option>
                ))}
              </select>
            </div>
          )}
          <button className="btn btn-primary w-100" type="submit">
            {isRegister ? 'Create account' : 'Log in'}
          </button>
        </form>
        <p className="text-center mt-3">
          {isRegister ? 'Already have an account?' : 'Do not have an account?'}
          {' '}
          <Link to={isRegister ? '/login' : '/register'} style={{ color: '#0d6efd' }}>
            {isRegister ? 'Log in' : 'Create an account'}
          </Link>
        </p>
      </div>
    </div>
  );
};

// ============================================================================
// Dashboard (inline) — success state after create (feature 10)
// ============================================================================
const Dashboard = ({ user }) => {
  const { sessionExpired, setSessionExpired } = useSession();
  const [applications, setApplications] = useState([]);
  const [permits, setPermits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState('info');

  const load = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const [aRes, pRes] = await Promise.all([
        fetch(`${API}/applications`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API}/permits`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      if (aRes.status === 401 || pRes.status === 401) { setSessionExpired(true); return; }
      if (!aRes.ok || !pRes.ok) throw new Error('Failed to load dashboard data');
      const apps = await aRes.json();
      const prmts = await pRes.json();
      setApplications(Array.isArray(apps) ? apps : []);
      setPermits(Array.isArray(prmts) ? prmts : []);
      setMsg('');
    } catch (err) {
      setMsg(err.message || 'Failed to load dashboard data');
      setMsgType('danger');
    } finally { setLoading(false); }
  };

  React.useEffect(() => { load(); }, []);

  const submitApp = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API}/applications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ referenceNumber: '', category: '', type: '', description: '', status: 'submitted' }),
      });
      const data = await res.json();
      if (res.ok) {
        setApplications([data, ...applications]);
        setMsg('Application created successfully');
        setMsgType('success');
      } else {
        setMsg(data.error || 'Failed to create application');
        setMsgType('danger');
      }
    } catch { setMsg('Failed to create application'); setMsgType('danger'); }
  };

  const submitPermit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API}/permits`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ permitNumber: '', status: 'active', expiryDate: '' }),
      });
      const data = await res.json();
      if (res.ok) {
        setPermits([data, ...permits]);
        setMsg('Permit issued successfully');
        setMsgType('success');
      } else {
        setMsg(data.error || 'Failed to issue permit');
        setMsgType('danger');
      }
    } catch { setMsg('Failed to issue permit'); setMsgType('danger'); }
  };

  const togglePermit = async (id, status) => {
    const token = localStorage.getItem('token');
    try {
      await fetch(`${API}/permits/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      });
      setPermits(permits.map((p) => (p.id === id ? { ...p, status } : p)));
      setMsg('Permit status updated');
      setMsgType('success');
    } catch { setMsg('Failed to update permit'); setMsgType('danger'); }
  };

  if (loading) return <div className="text-center py-5">Loading...</div>;

  return (
    <div className="py-4">
      {msg && (
        <div className={`alert alert-social ${msgType === 'success' ? 'alert-success' : 'alert-info'}`} role="alert">
          <Icon name={msgType === 'success' ? 'check' : 'alert'} size={18} />
          {msg}
        </div>
      )}
      <h2>Dashboard</h2>
      <div className="row g-3 mb-4">
        <div className="col-md-6">
          <div className="card p-3">
            <h5>New Application</h5>
            <form onSubmit={submitApp} className="row g-2">
              <div className="col-md-6"><input className="form-control form-control-sm" placeholder="Reference #" readonly /></div>
              <div className="col-md-6"><input className="form-control form-control-sm" placeholder="Category" readonly /></div>
              <div className="col-md-6"><input className="form-control form-control-sm" placeholder="Type" readonly /></div>
              <div className="col-12"><textarea className="form-control form-control-sm" rows={2} placeholder="Description" readonly /></div>
              <div className="col-12"><select className="form-select form-select-sm" disabled>
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select></div>
              <div className="col-12"><button className="btn btn-primary btn-sm w-100">Submit Application</button></div>
            </form>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card p-3">
            <h5>Issue Permit</h5>
            <form onSubmit={submitPermit} className="row g-2">
              <div className="col-md-6"><input className="form-control form-control-sm" placeholder="Permit #" readonly /></div>
              <div className="col-md-6"><input type="date" className="form-control form-control-sm" readonly /></div>
              <div className="col-md-6"><select className="form-select form-select-sm" disabled>
                <option value="active">Active</option>
                <option value="expired">Expired</option>
                <option value="suspended">Suspended</option>
              </select></div>
              <div className="col-12"><button className="btn btn-primary btn-sm w-100">Issue Permit</button></div>
            </form>
          </div>
        </div>
      </div>
      <div className="card mb-4">
        <div className="card-header"><strong>Applications</strong></div>
        <div className="card-body p-0">
          <table className="table table-sm mb-0">
            <thead><tr><th>Ref #</th><th>Category</th><th>Type</th><th>Status</th></tr></thead>
            <tbody>
              {applications.map((a) => (
                <tr key={a.id}><td>{a.referenceNumber}</td><td>{a.category}</td><td>{a.type}</td><td><span className="badge bg-secondary">{a.status}</span></td></tr>
              ))}
              {applications.length === 0 && <tr><td colSpan="4" className="text-center text-muted">No applications yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      <div className="card mb-4">
        <div className="card-header"><strong>Permits</strong></div>
        <div className="card-body p-0">
          <table className="table table-sm mb-0">
            <thead><tr><th>Permit #</th><th>Status</th><th>Expiry</th><th>Action</th></tr></thead>
            <tbody>
              {permits.map((p) => (
                <tr key={p.id}>
                  <td>{p.permitNumber}</td>
                  <td><span className={`badge ${p.status === 'active' ? 'bg-success' : 'bg-danger'}`}>{p.status}</span></td>
                  <td>{p.expiryDate || '-'}</td>
                  <td>
                    <button className="btn btn-sm btn-outline-primary me-1" onClick={() => togglePermit(p.id, p.status === 'active' ? 'expired' : 'active')}>
                      {p.status === 'active' ? 'Expire' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
              {permits.length === 0 && <tr><td colSpan="4" className="text-center text-muted">No permits yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Applicants — empty state (feature 1)
// ============================================================================
const ApplicantForm = () => {
  const { sessionExpired, setSessionExpired } = useSession();
  const [form, setForm] = useState({
    applicantType: 'individual', fullName: '', NRCOrPassportNumber: '',
    dateOfBirth: '', gender: '', phoneNumber: '', email: '',
    postalAddress: '', physicalAddress: ''
  });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const navigate = useNavigate();

  const validate = () => {
    const next = {};
    if (!form.fullName) next.fullName = 'Full name is required';
    if (!form.phoneNumber) next.phoneNumber = 'Phone number is required';
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/applicants`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.status === 401) { setSessionExpired(true); return; }
      if (res.ok) {
        setForm({ applicantType: 'individual', fullName: '', NRCOrPassportNumber: '', dateOfBirth: '', gender: '', phoneNumber: '', email: '', postalAddress: '', physicalAddress: '' });
        navigate('/applicants');
      } else {
        setError(data.error || 'Failed');
      }
    } catch { setError('Failed to add applicant'); }
  };

  return (
    <div className="py-4">
      <h2>Add Applicant</h2>
      {error && <div className="alert alert-danger">{error}</div>}
      <FormErrorBanner message="Please fix the fields marked below." onDismiss={() => setError('')} />
      <form onSubmit={handleSubmit} className="row g-3 mb-4">
        <div className="col-md-6"><label>Applicant Type</label><select className="form-select" value={form.applicantType} onChange={(e) => setForm({ ...form, applicantType: e.target.value })}><option value="individual">Individual</option><option value="company">Company</option><option value="cooperative">Cooperative</option><option value="church">Church</option><option value="institution">Institution</option></select></div>
        <FormField label="Full Name" id="app-fullname" type="text" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} error={fieldErrors.fullName} required />
        <div className="col-12"><label>NRC/Passport Number</label><input type="text" className="form-control" value={form.NRCOrPassportNumber} onChange={(e) => setForm({ ...form, NRCOrPassportNumber: e.target.value })} /></div>
        <div className="col-12"><label>Date of Birth</label><input type="date" className="form-control" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} /></div>
        <div className="col-12"><label>Gender</label><input type="text" className="form-control" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} /></div>
        <FormField label="Phone Number" id="app-phone" type="text" value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} error={fieldErrors.phoneNumber} required />
        <div className="col-12"><label>Email</label><input type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        <div className="col-12"><label>Postal Address</label><input type="text" className="form-control" value={form.postalAddress} onChange={(e) => setForm({ ...form, postalAddress: e.target.value })} /></div>
        <div className="col-12"><label>Physical Address</label><input type="text" className="form-control" value={form.physicalAddress} onChange={(e) => setForm({ ...form, physicalAddress: e.target.value })} /></div>
        <div className="col-12"><button className="btn btn-primary w-100">Save Applicant</button></div>
      </form>
    </div>
  );
};

const ApplicantsList = () => {
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${API}/applicants`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => res.json())
      .then(data => { setApplicants(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState variant="list" text="Loading applicants…" />;

  return (
    <div className="py-4">
      <h2>Applicants List</h2>
      {applicants.length === 0 && (
        <EmptyState
          icon="applicants"
          title="No applicants yet"
          description="Add an applicant so you can link them to applications and permits."
          actionLabel="Add applicant"
          actionHref="/applicants/new"
        />
      )}
      {applicants.length > 0 && (
        <table className="table table-sm">
          <thead><tr><th>#</th><th>Name</th><th>Type</th><th>Phone</th><th>Actions</th></tr></thead>
          <tbody>
            {applicants.map((a, i) => (
              <tr key={a.id}><td>{i + 1}</td><td>{a.fullName}</td><td>{a.applicantType}</td><td>{a.phoneNumber}</td><td><button className="btn btn-sm btn-outline-primary">View</button></td></tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

// ============================================================================
// Sites — empty state (feature 1)
// ============================================================================
const SitesList = () => {
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${API}/sites`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json()).then(d => { setSites(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState variant="list" text="Loading sites…" />;

  return (
    <div className="py-4">
      <h2>Sites List</h2>
      {sites.length === 0 && (
        <EmptyState
          icon="sites"
          title="No sites yet"
          description="Register a site so it can be linked to applications, permits, and inspections."
          actionLabel="Add site"
          actionHref="/sites/new"
        />
      )}
      {sites.length > 0 && (
        <table className="table table-sm"><thead><tr><th>Name</th><th>Type</th><th>Ward</th></tr></thead><tbody>{sites.map((s, i) => <tr key={s.id}><td>{s.name}</td><td>{s.type}</td><td>{s.ward}</td></tr>)}</tbody></table>
      )}
    </div>
  );
};

const SiteForm = () => {
  const [form, setForm] = useState({ name: '', type: 'land_parcel', locationGPS: '', boundaryGeojson: '', description: '', ward: '', township: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name) { setError('Site name is required'); return; }
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/sites`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) { navigate('/sites'); } else { setError(data.error || 'Failed'); }
    } catch { setError('Failed to add site'); }
  };

  if (error) return <div className="py-4 text-danger">{error}</div>;

  return (
    <div className="py-4">
      <h2>Add Site</h2>
      <form onSubmit={handleSubmit} className="row g-3 mb-4">
        <FormField label="Name" id="site-name" type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <div className="col-md-6"><label className="form-label">Type</label><select className="form-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="land_parcel">Land Parcel</option><option value="billboard">Billboard</option><option value="kiosk">Kiosk</option><option value="market_stall">Market Stall</option><option value="business_premises">Business Premises</option></select></div>
        <div className="col-12"><label className="form-label">Location (GPS)</label><input type="text" className="form-control" value={form.locationGPS} onChange={(e) => setForm({ ...form, locationGPS: e.target.value })} placeholder="lat,lng" /></div>
        <div className="col-12"><label className="form-label">Description</label><textarea className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        <div className="col-md-6"><label className="form-label">Ward</label><input type="text" className="form-control" value={form.ward} onChange={(e) => setForm({ ...form, ward: e.target.value })} /></div>
        <div className="col-md-6"><label className="form-label">Township</label><input type="text" className="form-control" value={form.township} onChange={(e) => setForm({ ...form, township: e.target.value })} /></div>
        <div className="col-12"><button className="btn btn-primary w-100">Save Site</button></div>
      </form>
    </div>
  );
};

// ============================================================================
// Inspections — empty state (feature 1)
// ============================================================================
const InspectionsList = () => {
  const [inspections, setInspections] = useState([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${API}/inspections`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json()).then(d => { setInspections(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState variant="list" text="Loading inspections…" />;

  return (
    <div className="py-4">
      <h2>Inspections List</h2>
      {inspections.length === 0 && (
        <EmptyState
          icon="inspections"
          title="No inspections yet"
          description="Schedule an inspection for a site to record findings and conditions."
          actionLabel="Add inspection"
          actionHref="/inspections/new"
        />
      )}
      {inspections.length > 0 && (
        <table className="table table-sm"><thead><tr><th>Site</th><th>Inspector</th><th>Status</th></tr></thead><tbody>{inspections.map((i, ix) => <tr key={i.id}><td>{i.siteId ? 'Site' : '—'}</td><td>{i.inspectorId ? 'Inspector' : '—'}</td><td>{i.status}</td></tr>)}</tbody></table>
      )}
    </div>
  );
};

const InspectionForm = () => {
  const [form, setForm] = useState({ siteId: '', inspectionDate: '', gpsCoordinates: '', photographs: [], boundarySketch: '', findings: '', recommendation: '', conditions: '', validityPeriod: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.siteId) { setError('Site ID is required'); return; }
    if (!form.inspectionDate) { setError('Inspection date is required'); return; }
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/inspections`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) { navigate('/inspections'); } else { setError(data.error || 'Failed'); }
    } catch { setError('Failed to add inspection'); }
  };

  if (error) return <div className="py-4 text-danger">{error}</div>;

  return (
    <div className="py-4">
      <h2>Add Inspection</h2>
      <form onSubmit={handleSubmit} className="row g-3 mb-4">
        <div className="col-md-6"><label className="form-label">Site ID</label><input type="text" className="form-control" value={form.siteId} onChange={(e) => setForm({ ...form, siteId: e.target.value })} required /></div>
        <div className="col-md-6"><label className="form-label">Inspection Date</label><input type="date" className="form-control" value={form.inspectionDate} onChange={(e) => setForm({ ...form, inspectionDate: e.target.value })} required /></div>
        <div className="col-12"><label className="form-label">GPS Coordinates</label><input type="text" className="form-control" value={form.gpsCoordinates} onChange={(e) => setForm({ ...form, gpsCoordinates: e.target.value })} placeholder="lat,lng" /></div>
        <div className="col-12"><label className="form-label">Findings</label><textarea className="form-control" value={form.findings} onChange={(e) => setForm({ ...form, findings: e.target.value })} /></div>
        <div className="col-12"><label className="form-label">Recommendation</label><input type="text" className="form-control" value={form.recommendation} onChange={(e) => setForm({ ...form, recommendation: e.target.value })} /></div>
        <div className="col-12"><label className="form-label">Conditions</label><textarea className="form-control" value={form.conditions} onChange={(e) => setForm({ ...form, conditions: e.target.value })} /></div>
        <div className="col-12"><label className="form-label">Validity Period</label><input type="text" className="form-control" value={form.validityPeriod} onChange={(e) => setForm({ ...form, validityPeriod: e.target.value })} /></div>
        <div className="col-12"><button className="btn btn-primary w-100">Save Inspection</button></div>
      </form>
    </div>
  );
};

// ============================================================================
// Stages — empty state (feature 1)
// ============================================================================
const StagesList = () => {
  const [stages, setStages] = useState([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${API}/stages`).then(r => r.json()).then(d => { setStages(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState variant="list" text="Loading stages…" />;

  return (
    <div className="py-4">
      <h2>Stages List</h2>
      {stages.length === 0 && (
        <EmptyState
          icon="stages"
          title="No stages yet"
          description="Add stages to track an application through review, inspection, and decision."
          actionLabel="Add stage"
          actionHref="/stages/new"
        />
      )}
      {stages.length > 0 && (
        <table className="table table-sm"><thead><tr><th>Application</th><th>Name</th><th>Status</th></tr></thead><tbody>{stages.map((s, ix) => <tr key={s.id}><td>{s.applicationId ? 'App' : '—'}</td><td>{s.name}</td><td>{s.status}</td></tr>)}</tbody></table>
      )}
    </div>
  );
};

const StageForm = () => {
  const [form, setForm] = useState({ applicationId: '', name: '', description: '', targetDays: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.applicationId) { setError('Application ID is required'); return; }
    if (!form.name) { setError('Stage name is required'); return; }
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/stages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) { navigate('/stages'); } else { setError(data.error || 'Failed'); }
    } catch { setError('Failed to add stage'); }
  };

  if (error) return <div className="py-4 text-danger">{error}</div>;

  return (
    <div className="py-4">
      <h2>Add Stage</h2>
      <form onSubmit={handleSubmit} className="row g-3 mb-4">
        <div className="col-md-6"><label className="form-label">Application ID</label><input type="text" className="form-control" value={form.applicationId} onChange={(e) => setForm({ ...form, applicationId: e.target.value })} required /></div>
        <div className="col-md-6"><label className="form-label">Name</label><input type="text" className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
        <div className="col-12"><label className="form-label">Description</label><textarea className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        <div className="col-md-6"><label className="form-label">Target Days</label><input type="number" className="form-control" value={form.targetDays} onChange={(e) => setForm({ ...form, targetDays: e.target.value })} /></div>
        <div className="col-12"><button className="btn btn-primary w-100">Save Stage</button></div>
      </form>
    </div>
  );
};

// ============================================================================
// Case notes — empty state (feature 1)
// ============================================================================
const CaseNotesList = () => {
  const [caseNotes, setCaseNotes] = useState([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${API}/case-notes`).then(r => r.json()).then(d => { setCaseNotes(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState variant="list" text="Loading case notes…" />;

  return (
    <div className="py-4">
      <h2>Case Notes</h2>
      {caseNotes.length === 0 && (
        <EmptyState
          icon="notes"
          title="No case notes yet"
          description="Add case notes to record decisions and discussions for an application."
          actionLabel="Add note"
          actionHref="/case-notes/new"
        />
      )}
      {caseNotes.length > 0 && (
        <table className="table table-sm"><thead><tr><th>Application</th><th>Note</th></tr></thead><tbody>{caseNotes.map((c, ix) => <tr key={c.id}><td>{c.applicationId ? 'App' : '—'}</td><td>{c.note.substring(0,30)}...</td></tr>)}</tbody></table>
      )}
    </div>
  );
};

// ============================================================================
// Committees — empty state (feature 1)
// ============================================================================
const CommitteesList = () => {
  const [committees, setCommittees] = useState([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${API}/committees`).then(r => r.json()).then(d => { setCommittees(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState variant="list" text="Loading committees…" />;

  return (
    <div className="py-4">
      <h2>Committees</h2>
      {committees.length === 0 && (
        <EmptyState
          icon="committees"
          title="No committees yet"
          description="Schedule a committee meeting to review applications and make decisions."
          actionLabel="Add committee"
          actionHref="/committees/new"
        />
      )}
      {committees.length > 0 && (
        <table className="table table-sm"><thead><tr><th>Name</th><th>Type</th><th>Status</th></tr></thead><tbody>{committees.map((c, ix) => <tr key={c.id}><td>{c.name}</td><td>{c.type}</td><td>{c.status}</td></tr>)}</tbody></table>
      )}
    </div>
  );
};

// ============================================================================
// Fee schedules — empty state (feature 1)
// ============================================================================
const FeeSchedulesList = () => {
  const [feeSchedules, setFeeSchedules] = useState([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${API}/fee-schedules`).then(r => r.json()).then(d => { setFeeSchedules(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState variant="list" text="Loading fee schedules…" />;

  return (
    <div className="py-4">
      <h2>Fee Schedules</h2>
      {feeSchedules.length === 0 && (
        <EmptyState
          icon="fees"
          title="No fee schedules yet"
          description="Add fee schedules so applicants know the cost for each application type."
          actionLabel="Add fee schedule"
          actionHref="/fee-schedules/new"
        />
      )}
      {feeSchedules.length > 0 && (
        <table className="table table-sm"><thead><tr><th>Type</th><th>Category</th><th>Amount</th></tr></thead><tbody>{feeSchedules.map((f, ix) => <tr key={f.id}><td>{f.applicationType}</td><td>{f.category}</td><td>{f.feeAmount} ZMW</td></tr>)}</tbody></table>
      )}
    </div>
  );
};

const FeeScheduleForm = () => {
  const [form, setForm] = useState({ applicationType: '', category: '', feeAmount: '', currency: 'ZMW', description: '', isActive: true });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.applicationType) { setError('Application type is required'); return; }
    if (!form.feeAmount) { setError('Fee amount is required'); return; }
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/fee-schedules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) { navigate('/fee-schedules'); } else { setError(data.error || 'Failed'); }
    } catch { setError('Failed to add fee schedule'); }
  };

  if (error) return <div className="py-4 text-danger">{error}</div>;

  return (
    <div className="py-4">
      <h2>Add Fee Schedule</h2>
      <form onSubmit={handleSubmit} className="row g-3 mb-4">
        <FormField label="Application Type" id="fee-type" type="text" value={form.applicationType} onChange={(e) => setForm({ ...form, applicationType: e.target.value })} required />
        <div className="col-md-6"><label className="form-label">Category</label><input type="text" className="form-control" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
        <FormField label="Fee Amount" id="fee-amount" type="number" step="0.01" value={form.feeAmount} onChange={(e) => setForm({ ...form, feeAmount: e.target.value })} required />
        <div className="col-md-6"><label className="form-label">Currency</label><input type="text" className="form-control" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} /></div>
        <div className="col-12"><label className="form-label">Description</label><textarea className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        <div className="col-12"><label className="form-check"><input className="form-check-input" type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active</label></div>
        <div className="col-12"><button className="btn btn-primary w-100">Save Fee Schedule</button></div>
      </form>
    </div>
  );
};

// ============================================================================
// Documents — empty state (feature 1)
// ============================================================================
const DocumentForm = () => {
  const [form, setForm] = useState({ name: '', type: '', url: '', relatedTo: 'application', relatedId: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name) { setError('Document name is required'); return; }
    if (!form.url) { setError('Document URL is required'); return; }
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/documents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) { navigate('/documents'); } else { setError(data.error || 'Failed'); }
    } catch { setError('Failed to add document'); }
  };

  if (error) return <div className="py-4 text-danger">{error}</div>;

  return (
    <div className="py-4">
      <h2>Add Document</h2>
      <form onSubmit={handleSubmit} className="row g-3 mb-4">
        <FormField label="Name" id="doc-name" type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <div className="col-md-6"><label className="form-label">Type</label><select className="form-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="application_form">Application Form</option><option value="site_plan">Site Plan</option><option value="title_deed">Title Deed</option><option value="id_copy">ID Copy</option><option value="other">Other</option></select></div>
        <FormField label="URL" id="doc-url" type="text" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} required />
        <div className="col-md-6"><label className="form-label">Related To</label><select className="form-select" value={form.relatedTo} onChange={(e) => setForm({ ...form, relatedTo: e.target.value })}><option value="application">Application</option><option value="permit">Permit</option></select></div>
        <div className="col-md-6"><label className="form-label">Related ID</label><input type="text" className="form-control" value={form.relatedId} onChange={(e) => setForm({ ...form, relatedId: e.target.value })} /></div>
        <div className="col-12"><button className="btn btn-primary w-100">Save Document</button></div>
      </form>
    </div>
  );
};

const DocumentsList = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${API}/documents`).then(r => r.json()).then(d => { setDocuments(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState variant="list" text="Loading documents…" />;

  return (
    <div className="py-4">
      <h2>Documents</h2>
      {documents.length === 0 && (
        <EmptyState
          icon="documents"
          title="No documents yet"
          description="Upload documents to attach them to applications or permits."
          actionLabel="Add document"
          actionHref="/documents/new"
        />
      )}
      {documents.length > 0 && (
        <table className="table table-sm"><thead><tr><th>Name</th><th>Type</th><th>Related</th></tr></thead><tbody>{documents.map((d, ix) => <tr key={d.id}><td>{d.name}</td><td>{d.type}</td><td>{d.relatedTo}:${d.relatedId}</td></tr>)}</tbody></table>
      )}
    </div>
  );
};

// ============================================================================
// Applications — empty state (feature 1) + validation (feature 9) + success (feature 10)
// ============================================================================
const createReference = () =>
  `APP-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

const ApplicationForm = () => {
  const { sessionExpired, setSessionExpired } = useSession();
  const [form, setForm] = useState(() => ({
    referenceNumber: createReference(),
    category: '', type: '', description: '', status: 'submitted', siteId: '', applicantId: '',
  }));
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [msg, setMsg] = useState('');
  const navigate = useNavigate();

  const validate = () => {
    const next = {};
    if (!form.category) next.category = 'Category is required';
    if (!form.type) next.type = 'Type is required';
    if (!form.description) next.description = 'Description is required';
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/applications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.status === 401) { setSessionExpired(true); return; }
      if (res.ok) {
        setForm({ referenceNumber: createReference(), category: '', type: '', description: '', status: 'submitted', siteId: '', applicantId: '' });
        setMsg('Application submitted successfully');
        navigate('/applications');
      } else {
        setError(data.error || 'Failed');
      }
    } catch { setError('Failed to submit application'); }
  };

  return (
    <div className="py-4">
      <h2>New Application</h2>
      {error && <div className="alert alert-danger">{error}</div>}
      <FormErrorBanner message="Please fix the fields marked below." onDismiss={() => setError('')} />
      <form onSubmit={handleSubmit} className="row g-3 mb-4">
        <div className="col-12"><label>Reference Number</label><input type="text" className="form-control" value={form.referenceNumber} onChange={(e) => setForm({ ...form, referenceNumber: e.target.value })} readonly /></div>
        <FormField label="Category" id="app-category" as="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} error={fieldErrors.category} required selectOptions={[
          { value: '', label: 'Select a category' },
          { value: 'Land and planning', label: 'Land and planning' },
          { value: 'Building', label: 'Building' },
          { value: 'Outdoor advertising', label: 'Outdoor advertising' },
          { value: 'Trade and business', label: 'Trade and business' },
          { value: 'Licensing', label: 'Licensing' },
          { value: 'Transport', label: 'Transport' },
          { value: 'Events and public space', label: 'Events and public space' },
          { value: 'Other services', label: 'Other services' },
        ]} />
        <FormField label="Type" id="app-type" type="text" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} error={fieldErrors.type} required placeholder="e.g. Land subdivision" />
        <FormField label="Description" id="app-description" as="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} error={fieldErrors.description} required rows={3} />
        <div className="col-12"><label>Status</label><select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
          <option value="submitted">Submitted</option>
          <option value="under_review">Under Review</option>
          <option value="inspection">Inspection</option>
          <option value="decision_pending">Decision Pending</option>
          <option value="approved">Approved</option>
          <option value="approved_with_conditions">Approved with Conditions</option>
          <option value="rejected">Rejected</option>
          <option value="expired">Expired</option>
        </select></div>
        <div className="col-12"><label>Site ID</label><input type="text" className="form-control" value={form.siteId} /></div>
        <div className="col-12"><label>Applicant ID</label><input type="text" className="form-control" value={form.applicantId} /></div>
        <div className="col-12"><button className="btn btn-primary w-100">Submit Application</button></div>
      </form>
      {msg && <div className="alert alert-success mt-3">{msg}</div>}
    </div>
  );
};

const ApplicationsList = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${API}/applications`).then(r => r.json()).then(d => { setApplications(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState variant="list" text="Loading applications…" />;

  return (
    <div className="py-4">
      <h2>Applications</h2>
      {applications.length === 0 && (
        <EmptyState
          icon="applications"
          title="No applications yet"
          description="Submit your first application to begin tracking it through review and decision."
          actionLabel="New application"
          actionHref="/applications/new"
        />
      )}
      {applications.length > 0 && (
        <table className="table table-sm"><thead><tr><th>Ref #</th><th>Category</th><th>Type</th><th>Status</th></tr></thead><tbody>{applications.map((a, ix) => <tr key={a.id}><td>{a.referenceNumber}</td><td>{a.category}</td><td>{a.type}</td><td><span className="badge bg-secondary">{a.status}</span></td></tr>)}</tbody></table>
      )}
    </div>
  );
};

const ApplicationDetail = () => {
  const { referenceNumber } = useParams();
  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  React.useEffect(() => {
    fetch(`${API}/applications/reference/${referenceNumber}`).then(r => {
      if (!r.ok) { setError('Application not found'); setLoading(false); return; }
      return r.json();
    }).then(d => { setApp(d); setLoading(false); }).catch(() => { setError('Failed to load application'); setLoading(false); });
  }, [referenceNumber]);

  if (loading) return <LoadingState variant="detail" text="Loading application…" />;
  if (error) return <ErrorState title="Application not found" message={error} fix="Check the reference number and try again, or return to the dashboard." backLabel="Back to dashboard" backHref="/" />;
  if (!app) return <div className="py-4">Application not found</div>;
  return (
    <div className="py-4">
      <h2>Application Details</h2>
      <p><strong>Reference:</strong> {app.referenceNumber}</p>
      <p><strong>Category:</strong> {app.category}</p>
      <p><strong>Type:</strong> {app.type}</p>
      <p><strong>Description:</strong> {app.description}</p>
      <p><strong>Status:</strong> {app.status}</p>
    </div>
  );
};

// ============================================================================
// Permits — empty state (feature 1)
// ============================================================================
const PermitsPage = () => {
  const [permits, setPermits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    permitNumber: '', type: '', category: '', status: 'active', expiryDate: '',
    siteId: '', applicantId: '', applicationId: '',
  });
  const [saving, setSaving] = useState(false);
  const [applicants, setApplicants] = useState([]);
  const [sites, setSites] = useState([]);
  const [applications, setApplications] = useState([]);

  const load = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/permits`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('Failed to load permits');
      const data = await res.json();
      setPermits(Array.isArray(data) ? data : []);
      setMsg('');
    } catch (err) {
      setMsg(err.message || 'Failed to load permits');
    } finally { setLoading(false); }
  };

  const loadOptions = async () => {
    const token = localStorage.getItem('token');
    const headers = { Authorization: `Bearer ${token}` };
    const [aRes, sRes, appRes] = await Promise.all([
      fetch(`${API}/applicants`, { headers }),
      fetch(`${API}/sites`, { headers }),
      fetch(`${API}/applications`, { headers }),
    ]);
    if (aRes.ok) { const data = await aRes.json(); setApplicants(Array.isArray(data) ? data.filter((item) => item && item.id) : []); }
    if (sRes.ok) { const data = await sRes.json(); setSites(Array.isArray(data) ? data.filter((item) => item && item.id) : []); }
    if (appRes.ok) { const data = await appRes.json(); setApplications(Array.isArray(data) ? data.filter((item) => item && item.id) : []); }
  };

  React.useEffect(() => { load(); loadOptions(); }, []);

  const update = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const toggleStatus = async (permit) => {
    const token = localStorage.getItem('token');
    const next = permit.status === 'active' ? 'expired' : 'active';
    try {
      const res = await fetch(`${API}/permits/${permit.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) throw new Error('Failed to update permit');
      setPermits(permits.map((p) => (p.id === permit.id ? { ...p, status: next } : p)));
      setMsg('Permit status updated');
    } catch (err) {
      setMsg(err.message || 'Failed to update permit');
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/permits`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          permitNumber: form.permitNumber, type: form.type, category: form.category,
          status: form.status, expiryDate: form.expiryDate || null, siteId: form.siteId || null,
          applicantId: form.applicantId || null, applicationId: form.applicationId || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to create permit');
      setShowModal(false);
      setForm({ permitNumber: '', type: '', category: '', status: 'active', expiryDate: '', siteId: '', applicantId: '', applicationId: '' });
      setMsg('Permit created successfully');
      load();
    } catch (err) {
      setMsg(err.message || 'Failed to create permit');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-content">
      {msg && <div className={`alert alert-social ${msg.includes('Failed') || msg.includes('failed') ? 'alert-danger' : 'alert-info'}`}>{msg}</div>}
      <h2>Permits</h2>
      <button type="button" className="btn btn-primary mb-3" onClick={() => setShowModal(true)}>
        <Icon name="plus" size={18} /> New permit
      </button>

      {loading ? (
        <LoadingState text="Loading permits…" />
      ) : (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>All permits</h2>
              <p>{permits.length} permit{permits.length === 1 ? '' : 's'} on record.</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="table app-table">
              <thead>
                <tr>
                  <th>Permit number</th><th>Type / category</th><th>Status</th><th>Expiry</th><th>Linked record</th><th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {permits.length === 0 && (
                  <tr>
                    <td colSpan="6">
                      <EmptyState
                        icon="permits"
                        title="No permits yet"
                        description="Create your first permit to begin tracking validity and status."
                        actionLabel="New permit"
                        actionOnClick={() => setShowModal(true)}
                      />
                    </td>
                  </tr>
                )}
                {permits.map((permit) => (
                  <tr key={permit.id}>
                    <td>
                      <Link className="table-link" to={`/permits/number/${permit.permitNumber}`}>
                        {permit.permitNumber || '—'}
                      </Link>
                    </td>
                    <td>
                      <strong>{permit.type || '—'}</strong>
                      <small className="table-subtext">{permit.category || 'General'}</small>
                    </td>
                    <td><span className={`badge ${permit.status === 'active' ? 'bg-success' : 'bg-danger'}`}>{permit.status}</span></td>
                    <td>{permit.expiryDate || '—'}</td>
                    <td>
                      {permit.application?.referenceNumber || permit.applicationId
                        ? `Application ${permit.application?.referenceNumber || permit.applicationId}`
                        : permit.site?.name || permit.siteId
                          ? `Site ${permit.site?.name || permit.siteId}`
                          : '—'}
                    </td>
                    <td className="actions-col">
                      <div className="row-actions">
                        <Link className="btn btn-sm btn-outline-social" to={`/permits/number/${permit.permitNumber}`}>View</Link>
                        <button type="button" className="btn btn-sm btn-outline-social" onClick={() => toggleStatus(permit)}>
                          {permit.status === 'active' ? 'Expire' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="modal" style={{ display: showModal ? 'block' : 'none', position: 'fixed', inset: 0, zIndex: 1060, background: 'rgba(43,26,32,0.45)' }} onClick={() => setShowModal(false)}>
        <div className="modal-dialog" style={{ position: 'absolute', top: '10%', left: '50%', transform: 'translateX(-50%)', width: 'min(600px, 92%)', background: '#fff', borderRadius: '20px', padding: '24px', boxShadow: 'var(--shadow-lg)', border: '1px solid var(--border)' }} onClick={(e) => e.stopPropagation()}>
          <h3 style={{ marginTop: 0 }}>New permit</h3>
          <form onSubmit={handleCreate} className="row g-3">
            <div className="col-md-6"><label className="form-label">Permit number</label><input className="form-control" value={form.permitNumber} onChange={update('permitNumber')} placeholder="e.g. PMT-2026-001" /></div>
            <div className="col-md-6"><label className="form-label">Status</label><select className="form-select" value={form.status} onChange={update('status')}>
<option value="active">Active</option>
<option value="expired">Expired</option>
<option value="suspended">Suspended</option>
</select></div>
            <div className="col-md-6"><label className="form-label">Type</label><input className="form-control" value={form.type} onChange={update('type')} placeholder="e.g. Operating" /></div>
            <div className="col-md-6"><label className="form-label">Category</label><input className="form-control" value={form.category} onChange={update('category')} placeholder="e.g. Trade" /></div>
            <div className="col-md-6"><label className="form-label">Expiry date</label><input type="date" className="form-control" value={form.expiryDate} onChange={update('expiryDate')} /></div>
            <div className="col-md-6"><label className="form-label">Application</label><select className="form-select" value={form.applicationId} onChange={update('applicationId')}><option value="">No application / not linked</option>{applications.map((app) => (<option key={app.id} value={app.id}>{app.referenceNumber}{app.category ? ` · ${app.category}` : ''}</option>))}</select></div>
            <div className="col-md-6"><label className="form-label">Site *</label><select className="form-select" value={form.siteId} onChange={update('siteId')} required><option value="">Select a site…</option>{sites.map((site) => (<option key={site.id} value={site.id}>{site.name}{site.type ? ` · ${site.type}` : ''}{site.ward ? ` · ${site.ward}` : ''}</option>))}</select></div>
            <div className="col-md-6"><label className="form-label">Applicant *</label><select className="form-select" value={form.applicantId} onChange={update('applicantId')} required><option value="">Select an applicant…</option>{applicants.map((applicant) => (<option key={applicant.id} value={applicant.id}>{applicant.fullName}{applicant.phoneNumber ? ` · ${applicant.phoneNumber}` : ''}</option>))}</select></div>
            <div className="col-12" style={{ marginTop: 8 }}>
              <button type="button" className="btn btn-outline-social" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Creating…' : 'Create permit'}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Search — no results suggestions (feature 6)
// ============================================================================
const SearchPage = () => {
  const [params] = React.useState(new URLSearchParams(window.location.search));
  const query = (params.get('q') || '').trim();
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [permits, setPermits] = useState([]);
  const [loading, setLoading] = useState(Boolean(query));
  const [error, setError] = useState('');

  const matches = (values, query) =>
    values.filter((value) => value !== null && value !== undefined && String(value).toLowerCase().includes(query)).length > 0;

  React.useEffect(() => {
    if (!query) { setApplications([]); setPermits([]); setLoading(false); setError(''); return; }
    let active = true;
    const token = localStorage.getItem('token');
    setLoading(true); setError('');
    Promise.all([
      fetch(`${API}/applications`, { headers: { Authorization: `Bearer ${token}` } }),
      fetch(`${API}/permits`, { headers: { Authorization: `Bearer ${token}` } }),
    ])
      .then(([appRes, permitRes]) => {
        if (!appRes.ok || !permitRes.ok) throw new Error('Failed to search records');
        return Promise.all([appRes.json(), permitRes.json()]);
      })
      .then(([apps, prmts]) => {
        if (!active) return;
        setApplications(Array.isArray(apps) ? apps : []);
        setPermits(Array.isArray(prmts) ? prmts : []);
      })
      .catch((err) => { if (active) setError(err.message || 'Failed to search records'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [query]);

  const q = query.toLowerCase();
  const appResults = applications.filter((app) => matches([app.referenceNumber, app.category, app.type, app.status, app.description], q));
  const permitResults = permits.filter((permit) => matches([permit.permitNumber, permit.type, permit.category, permit.status, permit.expiryDate], q));
  const totalResults = appResults.length + permitResults.length;

  const suggestions = ['applications', 'permits', 'approved', 'under review', 'active', 'land'];

  return (
    <div className="page-content">
      <h2>Search</h2>
      <p style={{ color: 'var(--muted)' }}>Search your applications and permits by reference, type, status, or category.</p>
      <form
        className="panel search-panel"
        onSubmit={(event) => {
          event.preventDefault();
          const value = new FormData(event.currentTarget).get('q');
          navigate(value && String(value).trim() ? `/search?q=${encodeURIComponent(String(value).trim())}` : '/search');
        }}
      >
        <div className="search-panel-icon"><Icon name="search" size={22} /></div>
        <input name="q" type="search" key={query} defaultValue={query} placeholder="Search applications, permits, categories, statuses…" aria-label="Search applications and permits" />
        <button type="submit" className="btn btn-primary">Search</button>
      </form>
      {error && <div className="alert alert-social alert-danger" role="alert"><Icon name="alert" size={18} /> {error}</div>}
      {!query ? (
        <section className="panel">
          <EmptyState
            icon="search"
            title="Start with a reference or keyword"
            description="Try a permit number, application reference, category, or status such as approved or under review."
            actionLabel="Browse applications"
            actionHref="/applications"
          >
            <div className="quick-suggestions">
              {suggestions.map((term) => (
                <button key={term} type="button" className="chip" onClick={() => navigate(`/search?q=${encodeURIComponent(term)}`)}>
                  {term}
                </button>
              ))}
            </div>
          </EmptyState>
        </section>
      ) : loading ? (
        <LoadingState text="Searching records…" />
      ) : totalResults === 0 ? (
        <NoSearchResults
          query={query}
          suggestions={suggestions}
          onSuggest={(term) => navigate(`/search?q=${encodeURIComponent(term)}`)}
          onNewSearch={() => navigate('/search')}
        />
      ) : (
        <>
          <div className="result-summary">
            <span>{appResults.length} application{appResults.length === 1 ? '' : 's'}</span>
            <span>{permitResults.length} permit{permitResults.length === 1 ? '' : 's'}</span>
          </div>
          <section className="panel">
            <div className="panel-header"><div><h2>Applications</h2><p>{appResults.length} matching application{appResults.length === 1 ? '' : 's'}</p></div></div>
            <div className="table-wrap">
              <table className="table app-table">
                <thead><tr><th>Reference</th><th>Category</th><th>Type</th><th>Status</th><th className="actions-col">Action</th></tr></thead>
                <tbody>
                  {appResults.length === 0 && (
                    <tr><td colSpan="5" className="table-empty">No applications match that search.</td></tr>
                  )}
                  {appResults.map((app) => (
                    <tr key={app.id}><td><Link className="table-link" to={`/applications/reference/${app.referenceNumber}`}>{app.referenceNumber || '—'}</Link></td><td>{app.category || '—'}</td><td>{app.type || '—'}</td><td><span className="badge bg-secondary">{app.status}</span></td><td className="actions-col"><Link className="btn btn-sm btn-outline-social" to={`/applications/reference/${app.referenceNumber}`}>Open</Link></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <section className="panel">
            <div className="panel-header"><div><h2>Permits</h2><p>{permitResults.length} matching permit{permitResults.length === 1 ? '' : 's'}</p></div></div>
            <div className="table-wrap">
              <table className="table app-table">
                <thead><tr><th>Permit</th><th>Type / category</th><th>Status</th><th>Expiry</th><th className="actions-col">Action</th></tr></thead>
                <tbody>
                  {permitResults.length === 0 && (
                    <tr><td colSpan="5" className="table-empty">No permits match that search.</td></tr>
                  )}
                  {permitResults.map((permit) => (
                    <tr key={permit.id}><td><Link className="table-link" to={`/permits/number/${permit.permitNumber}`}>{permit.permitNumber || '—'}</Link></td><td><strong>{permit.type || '—'}</strong><small className="table-subtext">{permit.category || 'General'}</small></td><td><span className="badge bg-secondary">{permit.status}</span></td><td>{permit.expiryDate || '—'}</td><td className="actions-col"><Link className="btn btn-sm btn-outline-social" to={`/permits/number/${permit.permitNumber}`}>Open</Link></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};

const PermitDetail = () => {
  const { permitNumber } = useParams();
  const [permit, setPermit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  React.useEffect(() => {
    fetch(`${API}/permits/number/${permitNumber}`).then(r => {
      if (!r.ok) { setError('Permit not found'); setLoading(false); return; }
      return r.json();
    }).then(d => { setPermit(d); setLoading(false); }).catch(() => { setError('Failed to load permit'); setLoading(false); });
  }, [permitNumber]);

  if (loading) return <LoadingState variant="detail" text="Loading permit…" />;
  if (error) return <ErrorState title="Permit not found" message={error} fix="Check the permit number and try again, or return to the dashboard." backLabel="Back to dashboard" backHref="/" />;
  if (!permit) return <div className="py-4">Permit not found</div>;
  return (
    <div className="py-4">
      <h2>Permit Details</h2>
      <p><strong>Permit #:</strong> {permit.permitNumber}</p>
      <p><strong>Type:</strong> {permit.type}</p>
      <p><strong>Category:</strong> {permit.category}</p>
      <p><strong>Site:</strong> {permit.siteId ? 'Linked' : 'Not linked'}</p>
      <p><strong>Applicant:</strong> {permit.applicantId ? 'Linked' : 'Not linked'}</p>
      <p><strong>Issue Date:</strong> {permit.issueDate}</p>
      <p><strong>Expiry Date:</strong> {permit.expiryDate}</p>
      <p><strong>Status:</strong> {permit.status}</p>
      <p><strong>QR Code:</strong> {permit.qrCodeUrl || 'Not generated'}</p>
    </div>
  );
};

// ============================================================================
// NotFound (feature 1 empty-style)
// ============================================================================
const NotFound = () => (
  <div className="page-content" style={{ marginTop: '10vh' }}>
    <ErrorState
      title="Page not found"
      message="The page you are looking for does not exist or has been moved."
      fix="Return to the dashboard or use the search bar to find an application or permit."
      backLabel="Back to dashboard"
      backHref="/"
    />
  </div>
);

export default App;
