import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, Link } from 'react-router-dom';

const API = '/api';

const App = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const raw = localStorage.getItem('token');
    if (raw) {
      try {
        const payload = JSON.parse(atob(raw.split('.')[1]));
        setUser({ id: payload.id, email: payload.email, role: payload.role });
      } catch { localStorage.removeItem('token'); }
    }
    setLoading(false);
  }, []);

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    navigate('/login');
  };

  if (loading) return <div className="min-vh-100 d-flex align-items-center justify-content-center">Loading...</div>;

  const requireAuth = (el) => (user ? el : <Navigate to="/login" replace />);

  return (
    <Router>
      <div className="min-vh-100">
        <nav className="navbar navbar-expand-lg navbar-dark bg-primary mb-4">
          <div className="container-fluid">
            <Link to="/" className="navbar-brand">Council Permits</Link>
            <div className="d-flex">
              {user ? (
                <>
                  <span className="navbar-text me-3">Logged in as {user.email}</span>
                  <button className="btn btn-light btn-sm" onClick={logout}>Logout</button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn btn-light btn-sm me-2">Login</Link>
                  <Link to="/register" className="btn btn-light btn-sm">Register</Link>
                </>
              )}
            </div>
          </div>
        </nav>

        <Routes>
          <Route path="/login" element={<Login setUser={setUser} />} />
          <Route path="/register" element={<Register setUser={setUser} />} />
          <Route path="/" element={requireAuth(<Dashboard user={user} />)} />
        </Routes>
      </div>
    </Router>
  );
};

const Login = ({ setUser }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('token', data.token);
        setUser({ id: data.id, email: data.email, role: data.role });
        navigate('/');
      } else {
        setError(data.error || 'Login failed');
      }
    } catch { setError('Login failed. Try again.'); }
  };

  return (
    <div className="d-flex align-items-center justify-content-center min-vh-100">
      <div className="card p-4" style={{ width: '100%', maxWidth: 400 }}>
        <h3 className="text-center mb-4">Login</h3>
        {error && <div className="alert alert-danger">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label">Email</label>
            <input type="email" className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="mb-3">
            <label className="form-label">Password</label>
            <input type="password" className="form-control" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button className="btn btn-primary w-100" type="submit">Login</button>
        </form>
        <p className="text-center mt-3">Don't have an account? <Link to="/register" style={{ color: '#0d6efd' }}>Register</Link></p>
      </div>
    </div>
  );
};

const Register = ({ setUser }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('clerk');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch(`${API}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('token', data.token);
        setUser({ id: data.id, email: data.email, role: data.role });
        navigate('/');
      } else {
        setError(data.error || 'Registration failed');
      }
    } catch { setError('Registration failed. Try again.'); }
  };

  return (
    <div className="d-flex align-items-center justify-content-center min-vh-100">
      <div className="card p-4" style={{ width: '100%', maxWidth: 400 }}>
        <h3 className="text-center mb-4">Register</h3>
        {error && <div className="alert alert-danger">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label">Full Name</label>
            <input type="text" className="form-control" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="mb-3">
            <label className="form-label">Email</label>
            <input type="email" className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="mb-3">
            <label className="form-label">Password</label>
            <input type="password" className="form-control" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <div className="mb-3">
            <label className="form-label">Role</label>
            <select className="form-select" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="clerk">Clerk</option>
              <option value="planner">Planner</option>
            </select>
          </div>
          <button className="btn btn-primary w-100" type="submit">Register</button>
        </form>
        <p className="text-center mt-3">Already have an account? <Link to="/login" style={{ color: '#0d6efd' }}>Login</Link></p>
      </div>
    </div>
  );
};

const Dashboard = ({ user }) => {
  const [applications, setApplications] = useState([]);
  const [permits, setPermits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ referenceNumber: '', category: '', type: '', description: '', status: 'submitted' });
  const [permitForm, setPermitForm] = useState({ permitNumber: '', status: 'active', expiryDate: '' });
  const [msg, setMsg] = useState('');
  const navigate = useNavigate();

  const load = async () => {
    const token = localStorage.getItem('token');
    try {
      const [aRes, pRes] = await Promise.all([
        fetch(`${API}/applications`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API}/permits`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      const apps = await aRes.json();
      const prmts = await pRes.json();
      setApplications(Array.isArray(apps) ? apps : []);
      setPermits(Array.isArray(prmts) ? prmts : []);
    } catch { setMsg('Failed to load data'); } finally { setLoading(false); }
  };

  React.useEffect(() => { load(); }, []);

  const submitApp = async (e) => {
    e.preventDefault();
    setMsg('');
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API}/applications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        setApplications([data, ...applications]);
        setForm({ referenceNumber: '', category: '', type: '', description: '', status: 'submitted' });
        setMsg('Application created');
      } else {
        setMsg(data.error || 'Failed');
      }
    } catch { setMsg('Failed to create application'); }
  };

  const submitPermit = async (e) => {
    e.preventDefault();
    setMsg('');
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API}/permits`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(permitForm),
      });
      const data = await res.json();
      if (res.ok) {
        setPermits([data, ...permits]);
        setPermitForm({ permitNumber: '', status: 'active', expiryDate: '' });
        setMsg('Permit issued');
      } else {
        setMsg(data.error || 'Failed');
      }
    } catch { setMsg('Failed to issue permit'); }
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
    } catch { setMsg('Failed to update permit'); }
  };

  if (loading) return <div className="text-center py-5">Loading...</div>;

  return (
    <div className="container py-4">
      <h2>Dashboard</h2>
      {msg && <div className="alert alert-info">{msg}</div>}
      <div className="row g-3 mb-4">
        <div className="col-md-6">
          <div className="card p-3">
            <h5>New Application</h5>
            <form onSubmit={submitApp} className="row g-2">
              <div className="col-md-6"><input className="form-control form-control-sm" placeholder="Reference #" value={form.referenceNumber} onChange={(e) => setForm({ ...form, referenceNumber: e.target.value })} /></div>
              <div className="col-md-6"><input className="form-control form-control-sm" placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
              <div className="col-md-6"><input className="form-control form-control-sm" placeholder="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} /></div>
              <div className="col-12"><textarea className="form-control form-control-sm" rows={2} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="col-12"><select className="form-select form-select-sm" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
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
              <div className="col-md-6"><input className="form-control form-control-sm" placeholder="Permit #" value={permitForm.permitNumber} onChange={(e) => setPermitForm({ ...permitForm, permitNumber: e.target.value })} /></div>
              <div className="col-md-6"><input type="date" className="form-control form-control-sm" value={permitForm.expiryDate} onChange={(e) => setPermitForm({ ...permitForm, expiryDate: e.target.value })} /></div>
              <div className="col-md-6"><select className="form-select form-select-sm" value={permitForm.status} onChange={(e) => setPermitForm({ ...permitForm, status: e.target.value })}>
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

      <div className="card">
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

export default App;
