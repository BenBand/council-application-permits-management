import React, { useState, useEffect, useRef } from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import './index.css';

const App = () => {
  const [user, setUser] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const toastRef = useRef(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const showToast = (message, type = 'info') => {
    setNotifications([...notifications, { id: Date.now(), message, type }]);
    if (toastRef.current) {
      toastRef.current.classList.add('show');
      setTimeout(() => toastRef.current.classList.remove('show'), 3000);
    }
  };

  const logout = () => {
    localStorage.removeItem('user');
    setUser(null);
    showToast('Logged out successfully');
  };

  return (
    <div className="app-wrapper">
      {user ? (
        <>
          <header className="app-header">
            <div className="container">
              <h1>Council Applications & Permits Management</h1>
              <p>Modern council application processing system</p>
            </div>
          </header>
          
          <div className="container">
            <nav className="mb-3">
              <ul className="nav nav-pills">
                <li className="nav-item">
                  <button className="nav-link pink-btn" onClick={() => showToast('Dashboard selected')}>
                    <span className="spinner d-none" id="dashboard-spinner"></span>
                    Dashboard
                  </button>
                </li>
                <li className="nav-item">
                  <button className="nav-link" onclick="window.location.hash='applications'">
                    Applications
                  </button>
                </li>
                <li className="nav-item">
                  <button className="nav-link" onclick="window.location.hash='sites'">
                    Sites & Premises
                  </button>
                </li>
                <li className="nav-item">
                  <button className="nav-link" onclick="window.location.hash='permits'">
                    Permits & Licenses
                  </button>
                </li>
                <li className="nav-item">
                  <button className="nav-link" style={{ marginLeft: 'auto' }} onClick={logout}>
                    Logout
                  </button>
                </li>
              </ul>
            </nav>
            
            <main className="py-4">
              <section id="dashboard" className="row">
                <Col md={12}>
                  <Card className="pink-card">
                    <h3>Welcome, {user.name}</h3>
                    <p className="text-muted">Role: {user.role}</p>
                    <div className="row mt-3">
                      <Col md={4}>
                        <div className="pink-badge">Active Applications</div>
                        <div className="fs-5 fw-bold text-primary">12</div>
                      </Col>
                      <Col md={4}>
                        <div className="pink-badge">Pending Inspections</div>
                        <div className="fs-5 fw-bold text-warning">5</div>
                      </Col>
                      <Col md={4}>
                        <div className="pink-badge">Revenue This Month</div>
                        <div className="fs-5 fw-bold text-success">$45,200</div>
                      </Col>
                    </div>
                  </Card>
                </Col>
              </section>

              <section id="applications" className="row mt-4">
                <Col md={12}>
                  <Card className="pink-card">
                    <h3>Application Submissions</h3>
                    <div className="mb-3">
                      <button className="pink-btn" style={{ width: '100%' }}>
                        Submit New Application
                      </button>
                    </div>
                    <div className="table-responsive">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Reference #</th>
                            <th>Applicant</th>
                            <th>Type</th>
                            <th>Status</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td>REF-2024-001</td>
                            <td>John Doe</td>
                            <td>Land Allocation</td>
                            <td><span className="status-pending">Pending</span></td>
                            <td>
                              <button className="pink-btn pink-btn-sm" style={{ fontSize: '0.7rem', padding: '4px 8px' }}>View</button>
                              <button className="pink-btn pink-btn-sm" style={{ fontSize: '0.7rem', padding: '4px 8px', marginLeft: '4px' }}>Edit</button>
                            </td>
                          </tr>
                          <tr>
                            <td>REF-2024-002</td>
                            <td>ABC Trading</td>
                            <td>Trading License</td>
                            <td><span className="status-approved">Approved</span></td>
                            <td>
                              <button className="pink-btn pink-btn-sm" style={{ fontSize: '0.7rem', padding: '4px 8px' }}>View</button>
                            </td>
                          </tr>
                          <tr>
                            <td>REF-2024-003</td>
                            <email>Jane Smith</email>
                            <td>Billboard Permit</td>
                            <td><span className="status-rejected">Rejected</span></td>
                            <td>
                              <button className="pink-btn pink-btn-sm" style={{ fontSize: '0.7rem', padding: '4px 8px' }}>View</button>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </Card>
                </Col>
              </section>

              <section id="sites" className="row mt-4">
                <Col md={12}>
                  <Card className="pink-card">
                    <h3>Sites & Premises Register</h3>
                    <div className="mb-3">
                      <button className="pink-btn" style={{ width: '100%' }}>
                        Register New Site
                      </button>
                    </div>
                    <div className="table-responsive">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Site Name</th>
                            <th>Type</th>
                            <th>Location</th>
                            <th>Permits</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td>Plot 12, Roma Township</td>
                            <td>Land Parcel</td>
                            <td>Stand No. 45</td>
                            <td>2 permits</td>
                            <td>
                              <button className="pink-btn pink-btn-sm">View</button>
                            </td>
                          </tr>
                          <tr>
                            <td>Kiosk Spot 3</td>
                            <td>Kiosk</td>
                            <td>Market Area</td>
                            <td>1 permit</td>
                            <td>
                              <button className="pink-btn pink-btn-sm">View</button>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </Card>
                </Col>
              </section>

              <section id="permits" className="row mt-4">
                <Col md={12}>
                  <Card className="pink-card">
                    <h3>Permits & Licenses</h3>
                    <div className="mb-3">
                      <button className="pink-btn" style={{ width: '100%' }}>
                        Issue New Permit
                      </button>
                    </div>
                    <div className="table-responsive">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Permit #</th>
                            <th>Site</th>
                            <th>Applicant</th>
                            <th>Expires</th>
                            <th>Status</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td>PER-2024-001</td>
                            <td>Plot 12</td>
                            <td>John Doe</td>
                            <td>2025-12-31</td>
                            <td><span className="status-approved">Active</span></td>
                            <td>
                              <button className="pink-btn pink-btn-sm">View</button>
                              <button className="pink-btn pink-btn-sm" style={{ marginLeft: '4px' }}>Renew</button>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </Card>
                </Col>
              </section>
            </main>
          </div>

          <footer className="mt-auto py-3" style={{ background: '#faf3e0', borderTop: '1px solid #e5e7eb' }}>
            <div className="container">
              <p className="text-muted small">Council Applications & Permits Management System · Built with React & Node.js</p>
            </div>
          </footer>
        </>
      ) : (
        <div className="auth-screen min-vh-100 display-flex align-items-center justify-content-center">
          <div className="pink-card p-4" style={{ width: '350px', maxWidth: '90%' }}>
            <h2>Welcome Back</h2>
            <p className="text-muted mb-4">Please log in to access the council applications system.</p>
            <div className="mb-3">
              <input 
                type="email" 
                placeholder="Email address" 
                className="input-field" 
                onFocus={e => e.target.classList.add('focused') }
                onBlur={e => e.target.classList.remove('focused') }
              />
            </div>
            <div className="mb-3">
              <input 
                type="password" 
                placeholder="Password" 
                className="input-field" 
                onFocus={e => e.target.classList.add('focused') }
                onBlur={e => e.target.classList.remove('focused') }
              />
            </div>
            <button className="w-100 pink-btn" style={{ marginTop: '1rem' }}>
              Login
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;