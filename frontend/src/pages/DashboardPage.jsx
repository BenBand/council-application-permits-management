import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API } from '../api';
import { Avatar, Icon, PageHeader, StatusBadge } from '../components/ui';

const displayName = (email) => (email ? email.split('@')[0].replace(/[._-]+/g, ' ') : 'Account');

const stat = (label, value, hint, iconName, tone) => ({ label, value, hint, iconName, tone });

export default function DashboardPage({ user }) {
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
      if (!aRes.ok || !pRes.ok) throw new Error('Failed to load dashboard data');
      const apps = await aRes.json();
      const prmts = await pRes.json();
      setApplications(Array.isArray(apps) ? apps : []);
      setPermits(Array.isArray(prmts) ? prmts : []);
      setMsg('');
    } catch (err) {
      setMsg(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const togglePermit = async (permit, status) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API}/permits/${permit.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Failed to update permit');
      setPermits(permits.map((p) => (p.id === permit.id ? { ...p, status } : p)));
      setMsg('Permit status updated');
    } catch (err) {
      setMsg(err.message || 'Failed to update permit');
    }
  };

  if (loading) {
    return (
      <div className="loading-state large">
        <span className="spinner" />
        <span>Loading dashboard…</span>
      </div>
    );
  }

  const activePermits = permits.filter((p) => p.status === 'active').length;
  const underReview = applications.filter((a) => a.status === 'under_review' || a.status === 'inspection').length;

  const stats = [
    stat('Applications', applications.length, `${underReview} need review`, 'applications', 'mauve'),
    stat('Active permits', activePermits, `${permits.length - activePermits} inactive`, 'permits', 'pink'),
    stat('Total permits', permits.length, 'Issued by you', 'building', 'neutral'),
  ];

  return (
    <div className="page-content">
      {msg && <div className="alert alert-social alert-info">{msg}</div>}

      <PageHeader
        title="Dashboard"
        description={`Welcome back, ${displayName(user.email)}. Here is a live summary of your applications and permits.`}
      >
        <Link className="btn btn-primary" to="/applications/new">
          <Icon name="plus" size={18} />
          New application
        </Link>
      </PageHeader>

      <div className="stat-grid">
        {stats.map((item) => (
          <div className={`stat-card tone-${item.tone}`} key={item.label}>
            <div className="stat-icon">
              <Icon name={item.iconName} size={22} />
            </div>
            <div className="stat-body">
              <span>{item.label}</span>
              <strong>{item.value}</strong>
              <small>{item.hint}</small>
            </div>
          </div>
        ))}
      </div>

      <div className="quick-grid">
        <Link to="/applications/new" className="quick-card">
          <span className="quick-icon mauve">
            <Icon name="plus" size={22} />
          </span>
          <div className="quick-body">
            <strong>New application</strong>
            <p>Submit a new council application and track its review progress.</p>
          </div>
          <Icon name="arrow-left" size={18} className="quick-arrow" />
        </Link>
        <Link to="/permits" className="quick-card">
          <span className="quick-icon pink">
            <Icon name="permits" size={22} />
          </span>
          <div className="quick-body">
            <strong>Issue a permit</strong>
            <p>Create permits, manage expiry, and keep statuses up to date.</p>
          </div>
          <Icon name="arrow-left" size={18} className="quick-arrow" />
        </Link>
        <Link to="/payments" className="quick-card">
          <span className="quick-icon neutral">
            <Icon name="payments" size={22} />
          </span>
          <div className="quick-body">
            <strong>Payments</strong>
            <p>Review supported mobile money methods and payment guidance.</p>
          </div>
          <Icon name="arrow-left" size={18} className="quick-arrow" />
        </Link>
      </div>

      <div className="content-grid">
        <section className="panel span-7">
          <div className="panel-header">
            <div>
              <h2>Recent applications</h2>
              <p>Latest submissions across your council work.</p>
            </div>
            <Link className="link-quiet" to="/applications">
              View all
            </Link>
          </div>
          <div className="table-wrap">
            <table className="table app-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Category</th>
                  <th>Type</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {applications.length === 0 && (
                  <tr>
                    <td colSpan="4" className="table-empty">
                      No applications yet. Create your first application to get started.
                    </td>
                  </tr>
                )}
                {applications.slice(0, 6).map((app) => (
                  <tr key={app.id}>
                    <td>
                      <Link className="table-link" to={`/applications/reference/${app.referenceNumber}`}>
                        {app.referenceNumber || '—'}
                      </Link>
                    </td>
                    <td>{app.category || '—'}</td>
                    <td>{app.type || '—'}</td>
                    <td>
                      <StatusBadge status={app.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel span-5">
          <div className="panel-header">
            <div>
              <h2>Permits</h2>
              <p>Active and expired permits issued by you.</p>
            </div>
            <Link className="link-quiet" to="/permits">
              View all
            </Link>
          </div>
          <div className="table-wrap">
            <table className="table app-table">
              <thead>
                <tr>
                  <th>Permit</th>
                  <th>Status</th>
                  <th>Expiry</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {permits.length === 0 && (
                  <tr>
                    <td colSpan="4" className="table-empty">
                      No permits yet. Issue a permit to get started.
                    </td>
                  </tr>
                )}
                {permits.slice(0, 5).map((permit) => (
                  <tr key={permit.id}>
                    <td>
                      <Link className="table-link" to={`/permits/number/${permit.permitNumber}`}>
                        {permit.permitNumber || '—'}
                      </Link>
                    </td>
                    <td>
                      <StatusBadge status={permit.status} />
                    </td>
                    <td>{permit.expiryDate || '—'}</td>
                    <td className="row-actions">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-social"
                        onClick={() => togglePermit(permit, permit.status === 'active' ? 'expired' : 'active')}
                      >
                        {permit.status === 'active' ? 'Expire' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="panel payment-methods-panel">
        <div className="panel-header">
          <div>
            <h2>Supported payment methods</h2>
            <p>Mobile money options accepted for council permit payments.</p>
          </div>
          <Link className="link-quiet" to="/payments">
            Payment details
          </Link>
        </div>
        <div className="payment-tile-grid">
          <div className="payment-tile">
            <span className="payment-logo airtel">A</span>
            <div>
              <strong>Airtel Money</strong>
              <small>Mobile money</small>
            </div>
          </div>
          <div className="payment-tile">
            <span className="payment-logo zamtel">Z</span>
            <div>
              <strong>Zamtel</strong>
              <small>Mobile money</small>
            </div>
          </div>
          <div className="payment-tile">
            <span className="payment-logo mtn">M</span>
            <div>
              <strong>MTN Mobile Money</strong>
              <small>Mobile money</small>
            </div>
          </div>
        </div>
        <p className="payment-note">
          Payments are applied to the relevant application or permit. Keep your transaction reference for reconciliation.
        </p>
      </section>

      <div className="account-card">
        <Avatar email={user.email} size={48} />
        <div>
          <strong>{displayName(user.email)}</strong>
          <span>{user.email}</span>
        </div>
        <span className="role-chip">{String(user.role || '').replace(/_/g, ' ')}</span>
      </div>
    </div>
  );
}