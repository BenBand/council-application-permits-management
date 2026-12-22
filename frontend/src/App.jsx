import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import { Container, Navbar, Nav, Button } from 'react-bootstrap';

const API = (() => {
  const raw = import.meta.env.VITE_API_URL;
  const url = typeof raw === 'string' ? raw.trim().replace(/\/+$/, '') : '';
  if (!url) return '/api';
  if (/^https?:\/\//i.test(url)) {
    return /\/api$/i.test(url) ? url : `${url}/api`;
  }
  if (url.startsWith('/')) return url;
  return '/api';
})();

const App = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';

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

  return (
    <Container fluid>
      {!isAuthPage && (
        <Navbar bg="primary" variant="dark" expand="lg">
          <Navbar.Brand href="/">Council Permits Management</Navbar.Brand>
          <Navbar.Toggle aria-controls="basic-navbar-nav" />
          <Navbar.Collapse id="basic-navbar-nav">
            <Nav className="ms-auto">
              {user ? (
                <>
                  <Nav.Link key="1">Dashboard</Nav.Link>
                  <Nav.Link key="2">Applications</Nav.Link>
                  <Nav.Link key="3">Permits</Nav.Link>
                  <Nav.Link key="4">Sites</Nav.Link>
                  <Nav.Link key="5">Inspections</Nav.Link>
                  <Nav.Link key="6">Stages</Nav.Link>
                  <Nav.Link key="7">Case Notes</Nav.Link>
                  <Nav.Link key="8">Committees</Nav.Link>
                  <Nav.Link key="9">Fee Schedules</Nav.Link>
                  <Nav.Link key="10">Payments</Nav.Link>
                  <Nav.Link key="11">Applicants</Nav.Link>
                  <Nav.Link key="12">Documents</Nav.Link>
                  <Button variant="danger" size="sm" onClick={logout}>Logout</Button>
                </>
              ) : (
                <>
                  <Nav.Link key="13">Login</Nav.Link>
                  <Nav.Link key="14">Register</Nav.Link>
                </>
              )}
            </Nav>
          </Navbar.Collapse>
        </Navbar>
      )}

      <Routes>
        <Route path="/login" element={<Login setUser={setUser} />} />
        <Route path="/register" element={<Register setUser={setUser} />} />

        <Route path="/" element={user ? <Dashboard user={user} /> : <Navigate to="/login" replace />} />

        {/* Applicant routes */}
        <Route path="/applicants" element={<ApplicantsList />} />
        <Route path="/applicants/new" element={<ApplicantForm />} />

        {/* Site routes */}
        <Route path="/sites" element={<SitesList />} />
        <Route path="/sites/new" element={<SiteForm />} />

        {/* Inspection routes */}
        <Route path="/inspections" element={<InspectionsList />} />
        <Route path="/inspections/new" element={<InspectionForm />} />

        {/* Stage routes */}
        <Route path="/stages" element={<StagesList />} />
        <Route path="/stages/new" element={<StageForm />} />

        {/* Case Note routes */}
        <Route path="/case-notes" element={<CaseNotesList />} />

        {/* Committee routes */}
        <Route path="/committees" element={<CommitteesList />} />

        {/* Fee Schedule routes */}
        <Route path="/fee-schedules" element={<FeeSchedulesList />} />
        <Route path="/fee-schedules/new" element={<FeeScheduleForm />} />

        {/* Document routes */}
        <Route path="/documents" element={<DocumentsList />} />
        <Route path="/documents/new" element={<DocumentForm />} />

        {/* Application routes */}
        <Route path="/applications" element={<ApplicationsList />} />
        <Route path="/applications/new" element={<ApplicationForm />} />

        {/* Public lookup routes */}
        <Route path="/applications/reference/:referenceNumber" element={<ApplicationDetail />} />
        <Route path="/permits/number/:permitNumber" element={<PermitDetail />} />
      </Routes>
    </Container>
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
      if (!res.ok) {
        let msg = 'Login failed';
        try { msg = (await res.json()).error || msg; } catch { msg = `${msg} (${res.status})`; }
        return setError(msg);
      }
      const data = await res.json();
      localStorage.setItem('token', data.token);
      setUser({ id: data.id, email: data.email, role: data.role });
      navigate('/');
    } catch (err) { setError('Login failed. Try again. (' + err.message + ')'); }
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
      if (!res.ok) {
        let msg = 'Registration failed';
        try { msg = (await res.json()).error || msg; } catch { msg = `${msg} (${res.status})`; }
        return setError(msg);
      }
      const data = await res.json();
      localStorage.setItem('token', data.token);
      setUser({ id: data.id, email: data.email, role: data.role });
      navigate('/');
    } catch (err) { setError('Registration failed. Try again. (' + err.message + ')'); }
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
              <option value="surveyor">Surveyor</option>
              <option value="inspector">Inspector</option>
              <option value="committee_secretary">Committee Secretary</option>
              <option value="director">Director</option>
              <option value="auditor">Auditor</option>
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
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const [aRes, pRes] = await Promise.all([
        fetch(`${API}/applications`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API}/permits`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      const apps = await aRes.json();
      const prmts = await pRes.json();
      setApplications(Array.isArray(apps) ? apps : []);
      setPermits(Array.isArray(prmts) ? prmts : []);
      setMsg('');
    } catch (err) {
      setMsg('Failed to load data');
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
        setMsg('Application created');
      } else {
        setMsg(data.error || 'Failed');
      }
    } catch { setMsg('Failed to create application'); }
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
      setMsg('Permit status updated');
    } catch { setMsg('Failed to update permit'); }
  };

  if (loading) return <div className="text-center py-5">Loading...</div>;

  return (
    <div className="py-4">
      <h2>Dashboard</h2>
      {msg && <div className="alert alert-info">{msg}</div>}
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

      <div className="card mb-4">
        <div className="card-header"><strong>Supported Payment Methods</strong></div>
        <div className="card-body p-4 text-center">
          <div className="d-flex justify-content-center gap-4">
            <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/Airtel_logo.svg/1200px-Airtel_logo.svg.png" alt="Airtel" width="60" height="60" />
            <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/5/5b/Zamtel_logo.svg/1200px-Zamtel_logo.svg.png" alt="Zamtel" width="60" height="60" />
            <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/MTN_Group_Logo.svg/1200px-MTN_Group_Logo.svg.png" alt="MTN" width="60" height="60" />
          </div>
          <p className="text-muted small mt-2">Airtel Money, Zamtel, and MTN Mobile Money are supported for permit payments.</p>
        </div>
      </div>
    </div>
  );
};

const ApplicantForm = () => {
  const [form, setForm] = useState({
    applicantType: 'individual', fullName: '', NRCOrPassportNumber: '',
    dateOfBirth: '', gender: '', phoneNumber: '', email: '',
    postalAddress: '', physicalAddress: ''
  });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/applicants`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        setForm({ applicantType: 'individual', fullName: '', NRCOrPassportNumber: '', dateOfBirth: '', gender: '', phoneNumber: '', email: '', postalAddress: '', physicalAddress: '' });
      } else {
        setError(data.error || 'Failed');
      }
    } catch { setError('Failed to add applicant'); }
  };

  return (
    <div className="py-4">
      <h2>Add Applicant</h2>
      {error && <div className="alert alert-danger">{error}</div>}
      <form onSubmit={handleSubmit} className="row g-3 mb-4">
        <div className="col-md-6"><label>Applicant Type</label><select className="form-select" value={form.applicantType} onChange={(e) => setForm({ ...form, applicantType: e.target.value })}><option value="individual">Individual</option><option value="company">Company</option><option value="cooperative">Cooperative</option><option value="church">Church</option><option value="institution">Institution</option></select></div>
        <div className="col-md-6"><label>Full Name</label><input type="text" className="form-control" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required /></div>
        <div className="col-12"><label>NRC/Passport Number</label><input type="text" className="form-control" value={form.NRCOrPassportNumber} onChange={(e) => setForm({ ...form, NRCOrPassportNumber: e.target.value })} /></div>
        <div className="col-12"><label>Date of Birth</label><input type="date" className="form-control" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} /></div>
        <div className="col-12"><label>Gender</label><input type="text" className="form-control" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} /></div>
        <div className="col-12"><label>Phone Number</label><input type="text" className="form-control" value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} required /></div>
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

  if (loading) return <div className="py-4">Loading...</div>;

  return (
    <div className="py-4">
      <h2>Applicants List</h2>
      <table className="table table-sm">
        <thead><tr><th>#</th><th>Name</th><th>Type</th><th>Phone</th><th>Actions</th></tr></thead>
        <tbody>
          {applicants.map((a, i) => (
            <tr key={a.id}><td>{i + 1}</td><td>{a.fullName}</td><td>{a.applicantType}</td><td>{a.phoneNumber}</td><td><button className="btn btn-sm btn-outline-primary">View</button></td></tr>
          ))}
          {applicants.length === 0 && <tr><td colSpan="5" className="text-center text-muted">No applicants yet</td></tr>}
        </tbody>
      </table>
    </div>
  );
};

const SitesList = () => {
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${API}/sites`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json()).then(d => { setSites(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="py-4">Loading...</div>;
  return (<div className="py-4"><h2>Sites List</h2><table className="table table-sm"><thead><tr><th>Name</th><th>Type</th><th>Ward</th></tr></thead><tbody>{sites.map((s, i) => <tr key={s.id}><td>{s.name}</td><td>{s.type}</td><td>{s.ward}</td></tr>)}</tbody></table></div>);
};

const SiteForm = () => {
  const [form, setForm] = useState({ name: '', type: 'land_parcel', locationGPS: '', boundaryGeojson: '', description: '', ward: '', township: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/sites`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        navigate('/sites');
      } else {
        setError(data.error || 'Failed');
      }
    } catch { setError('Failed to add site'); }
  };

  if (error) return <div className="py-4 text-danger">{error}</div>;

  return (
    <div className="py-4">
      <h2>Add Site</h2>
      <form onSubmit={handleSubmit} className="row g-3 mb-4">
        <div className="col-md-6"><label className="form-label">Name</label><input type="text" className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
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

const InspectionsList = () => {
  const [inspections, setInspections] = useState([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${API}/inspections`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json()).then(d => { setInspections(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="py-4">Loading...</div>;
  return (<div className="py-4"><h2>Inspections List</h2><table className="table table-sm"><thead><tr><th>Site</th><th>Inspector</th><th>Status</th></tr></thead><tbody>{inspections.map((i, ix) => <tr key={i.id}><td>{i.siteId ? 'Site' : '—'}</td><td>{i.inspectorId ? 'Inspector' : '—'}</td><td>{i.status}</td></tr>)}</tbody></table></div>);
};

const InspectionForm = () => {
  const [form, setForm] = useState({ siteId: '', inspectionDate: '', gpsCoordinates: '', photographs: [], boundarySketch: '', findings: '', recommendation: '', conditions: '', validityPeriod: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/inspections`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        navigate('/inspections');
      } else {
        setError(data.error || 'Failed');
      }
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

const StagesList = () => {
  const [stages, setStages] = useState([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${API}/stages`).then(r => r.json()).then(d => { setStages(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="py-4">Loading...</div>;
  return (<div className="py-4"><h2>Stages List</h2><table className="table table-sm"><thead><tr><th>Application</th><th>Name</th><th>Status</th></tr></thead><tbody>{stages.map((s, ix) => <tr key={s.id}><td>{s.applicationId ? 'App' : '—'}</td><td>{s.name}</td><td>{s.status}</td></tr>)}</tbody></table></div>);
};

const StageForm = () => {
  const [form, setForm] = useState({ applicationId: '', name: '', description: '', targetDays: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/stages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        navigate('/stages');
      } else {
        setError(data.error || 'Failed');
      }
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

const CaseNotesList = () => {
  const [caseNotes, setCaseNotes] = useState([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${API}/case-notes`).then(r => r.json()).then(d => { setCaseNotes(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="py-4">Loading...</div>;
  return (<div className="py-4"><h2>Case Notes</h2><table className="table table-sm"><thead><tr><th>Application</th><th>Note</th></tr></thead><tbody>{caseNotes.map((c, ix) => <tr key={c.id}><td>{c.applicationId ? 'App' : '—'}</td><td>{c.note.substring(0,30)}...</td></tr>)}</tbody></table></div>);
};

const CommitteesList = () => {
  const [committees, setCommittees] = useState([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${API}/committees`).then(r => r.json()).then(d => { setCommittees(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="py-4">Loading...</div>;
  return (<div className="py-4"><h2>Committees</h2><table className="table table-sm"><thead><tr><th>Name</th><th>Type</th><th>Status</th></tr></thead><tbody>{committees.map((c, ix) => <tr key={c.id}><td>{c.name}</td><td>{c.type}</td><td>{c.status}</td></tr>)}</tbody></table></div>);
};

const FeeSchedulesList = () => {
  const [feeSchedules, setFeeSchedules] = useState([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${API}/fee-schedules`).then(r => r.json()).then(d => { setFeeSchedules(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="py-4">Loading...</div>;
  return (<div className="py-4"><h2>Fee Schedules</h2><table className="table table-sm"><thead><tr><th>Type</th><th>Category</th><th>Amount</th></tr></thead><tbody>{feeSchedules.map((f, ix) => <tr key={f.id}><td>{f.applicationType}</td><td>{f.category}</td><td>{f.feeAmount} ZMW</td></tr>)}</tbody></table></div>);
};

const FeeScheduleForm = () => {
  const [form, setForm] = useState({ applicationType: '', category: '', feeAmount: '', currency: 'ZMW', description: '', isActive: true });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/fee-schedules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        navigate('/fee-schedules');
      } else {
        setError(data.error || 'Failed');
      }
    } catch { setError('Failed to add fee schedule'); }
  };

  if (error) return <div className="py-4 text-danger">{error}</div>;

  return (
    <div className="py-4">
      <h2>Add Fee Schedule</h2>
      <form onSubmit={handleSubmit} className="row g-3 mb-4">
        <div className="col-md-6"><label className="form-label">Application Type</label><input type="text" className="form-control" value={form.applicationType} onChange={(e) => setForm({ ...form, applicationType: e.target.value })} required /></div>
        <div className="col-md-6"><label className="form-label">Category</label><input type="text" className="form-control" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
        <div className="col-md-6"><label className="form-label">Fee Amount</label><input type="number" step="0.01" className="form-control" value={form.feeAmount} onChange={(e) => setForm({ ...form, feeAmount: e.target.value })} required /></div>
        <div className="col-md-6"><label className="form-label">Currency</label><input type="text" className="form-control" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} /></div>
        <div className="col-12"><label className="form-label">Description</label><textarea className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        <div className="col-12"><label className="form-check"><input className="form-check-input" type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active</label></div>
        <div className="col-12"><button className="btn btn-primary w-100">Save Fee Schedule</button></div>
      </form>
    </div>
  );
};

const DocumentForm = () => {
  const [form, setForm] = useState({ name: '', type: '', url: '', relatedTo: 'application', relatedId: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/documents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        navigate('/documents');
      } else {
        setError(data.error || 'Failed');
      }
    } catch { setError('Failed to add document'); }
  };

  if (error) return <div className="py-4 text-danger">{error}</div>;

  return (
    <div className="py-4">
      <h2>Add Document</h2>
      <form onSubmit={handleSubmit} className="row g-3 mb-4">
        <div className="col-md-6"><label className="form-label">Name</label><input type="text" className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
        <div className="col-md-6"><label className="form-label">Type</label><select className="form-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="application_form">Application Form</option><option value="site_plan">Site Plan</option><option value="title_deed">Title Deed</option><option value="id_copy">ID Copy</option><option value="other">Other</option></select></div>
        <div className="col-12"><label className="form-label">URL</label><input type="text" className="form-control" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} /></div>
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

  if (loading) return <div className="py-4">Loading...</div>;
  return (<div className="py-4"><h2>Documents</h2><table className="table table-sm"><thead><tr><th>Name</th><th>Type</th><th>Related</th></tr></thead><tbody>{documents.map((d, ix) => <tr key={d.id}><td>{d.name}</td><td>{d.type}</td><td>{d.relatedTo}:${d.relatedId}</td></tr>)}</tbody></table></div>);
};

const ApplicationForm = () => {
  const [form, setForm] = useState({ referenceNumber: '', category: '', type: '', description: '', status: 'submitted', siteId: '', applicantId: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/applications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await res.json;
      if (res.ok) {
        setForm({ referenceNumber: '', category: '', type: '', description: '', status: 'submitted', siteId: '', applicantId: '' });
      } else {
        setError(data.error || 'Failed');
      }
    } catch { setError('Failed to submit application'); }
  };

  return (
    <div className="py-4">
      <h2>New Application</h2>
      {error && <div className="alert alert-danger">{error}</div>}
      <form onSubmit={handleSubmit} className="row g-3 mb-4">
        <div className="col-12"><label>Reference Number</label><input type="text" className="form-control" value={form.referenceNumber} onChange={(e) => setForm({ ...form, referenceNumber: e.target.value })} readonly /></div>
        <div className="col-12"><label>Category</label><select className="form-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
          <option value="Land and planning">Land and planning</option>
          <option value="Building">Building</option>
          <option value="Outdoor advertising">Outdoor advertising</option>
          <option value="Trade and business">Trade and business</option>
          <option value="Licensing">Licensing</option>
          <option value="Transport">Transport</option>
          <option value="Events and public space">Events and public space</option>
          <option value="Other services">Other services</option>
        </select></div>
        <div className="col-12"><label>Type</label><input type="text" className="form-control" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} /></div>
        <div className="col-12"><label>Description</label><textarea className="form-control" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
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

  if (loading) return <div className="py-4">Loading...</div>;
  return (<div className="py-4"><h2>Applications</h2><table className="table table-sm"><thead><tr><th>Ref #</th><th>Category</th><th>Type</th><th>Status</th></tr></thead><tbody>{applications.map((a, ix) => <tr key={a.id}><td>{a.referenceNumber}</td><td>{a.category}</td><td>{a.type}</td><td><span className="badge bg-secondary">{a.status}</span></td></tr>)}</tbody></table></div>);
};

// Public application detail by reference number
const ApplicationDetail = () => {
  const { referenceNumber } = useParams();
  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    fetch(`${API}/applications/reference/${referenceNumber}`).then(r => r.json()).then(d => { setApp(d); setLoading(false); });
  }, [referenceNumber]);

  if (loading) return <div className="py-4">Loading...</div>;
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

// Permit detail by permit number
const PermitDetail = () => {
  const { permitNumber } = useParams();
  const [permit, setPermit] = useState(null);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    fetch(`${API}/permits/number/${permitNumber}`).then(r => r.json()).then(d => { setPermit(d); setLoading(false); });
  }, [permitNumber]);

  if (loading) return <div className="py-4">Loading...</div>;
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

export default App;