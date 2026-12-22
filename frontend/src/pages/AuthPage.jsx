import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API } from '../api';
import { Icon } from '../components/ui';

const roles = [
  'clerk',
  'planner',
  'surveyor',
  'inspector',
  'committee_secretary',
  'director',
  'auditor',
];

const roleLabels = {
  clerk: 'Clerk',
  planner: 'Planner',
  surveyor: 'Surveyor',
  inspector: 'Inspector',
  committee_secretary: 'Committee Secretary',
  director: 'Director',
  auditor: 'Auditor',
};

export default function AuthPage({ mode = 'login', setUser }) {
  const isRegister = mode === 'register';
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'clerk',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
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
      if (!res.ok) {
        let message = isRegister ? 'Registration failed' : 'Login failed';
        try {
          message = (await res.json()).error || message;
        } catch {
          message = `${message} (${res.status})`;
        }
        setError(message);
        return;
      }
      const data = await res.json();
      localStorage.setItem('token', data.token);
      setUser({ id: data.id, email: data.email, role: data.role });
      navigate('/');
    } catch (err) {
      setError(`${isRegister ? 'Registration' : 'Login'} failed. Check your connection and try again. (${err.message})`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-brand-panel">
        <div className="auth-brand-inner">
          <Link to="/" className="auth-brand">
            <span className="brand-mark large">
              <Icon name="shield" size={26} />
            </span>
            <span>
              <strong>PACE</strong>
              <small>Permit &amp; Application Council Engine</small>
            </span>
          </Link>

          <div className="auth-hero">
            <span className="auth-eyebrow">Council operations, simplified</span>
            <h2>Manage applications, permits, and inspections in one place.</h2>
            <p>
              A calm, professional workspace for councils to track submissions, issue permits, and keep every
              stage of the process moving.
            </p>
            <div className="auth-points">
              <div>
                <span className="auth-point-icon">
                  <Icon name="check" size={16} />
                </span>
                Unified application and permit tracking
              </div>
              <div>
                <span className="auth-point-icon">
                  <Icon name="check" size={16} />
                </span>
                Clear statuses and audit-friendly records
              </div>
              <div>
                <span className="auth-point-icon">
                  <Icon name="check" size={16} />
                </span>
                Mobile money payment guidance
              </div>
            </div>
          </div>

          <div className="auth-footer">PACE · Council Permits Management</div>
        </div>
        <div className="auth-orb auth-orb-one" />
        <div className="auth-orb auth-orb-two" />
      </div>

      <div className="auth-card-panel">
        <div className="auth-card">
          <div className="auth-mobile-brand">
            <span className="brand-mark">
              <Icon name="shield" size={22} />
            </span>
            <strong>PACE</strong>
          </div>

          <h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2>
          <p className="auth-subtitle">
            {isRegister
              ? 'Create an account to begin managing council applications and permits.'
              : 'Sign in to continue to your council dashboard.'}
          </p>

          {error && (
            <div className="alert alert-social alert-danger" role="alert">
              <Icon name="alert" size={18} />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {isRegister && (
              <div className="form-group">
                <label htmlFor="auth-name">Full name</label>
                <div className="input-with-icon">
                  <Icon name="applicants" size={18} />
                  <input
                    id="auth-name"
                    type="text"
                    value={form.name}
                    onChange={update('name')}
                    autoComplete="name"
                    placeholder="e.g. Jane Ng'wana"
                    required
                  />
                </div>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="auth-email">Email address</label>
              <div className="input-with-icon">
                <Icon name="applicants" size={18} />
                <input
                  id="auth-email"
                  type="email"
                  value={form.email}
                  onChange={update('email')}
                  autoComplete="email"
                  placeholder="you@council.gov"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="auth-password">Password</label>
              <div className="input-with-icon">
                <Icon name="shield" size={18} />
                <input
                  id="auth-password"
                  type="password"
                  value={form.password}
                  onChange={update('password')}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  placeholder="Enter your password"
                  required
                />
              </div>
            </div>

            {isRegister && (
              <div className="form-group">
                <label htmlFor="auth-role">Role</label>
                <div className="input-with-select">
                  <select id="auth-role" value={form.role} onChange={update('role')}>
                    {roles.map((role) => (
                      <option key={role} value={role}>
                        {roleLabels[role]}
                      </option>
                    ))}
                  </select>
                  <Icon name="chevron-down" size={18} />
                </div>
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-auth" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="spinner spinner-light" />
                  {isRegister ? 'Creating account…' : 'Signing in…'}
                </>
              ) : (
                <>
                  {isRegister ? 'Create account' : 'Log in'}
                  <Icon name="arrow-right" size={18} />
                </>
              )}
            </button>
          </form>

          <p className="auth-switch">
            {isRegister ? 'Already have an account?' : 'Do not have an account?'}{' '}
            <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Create an account'}</Link>
          </p>

          <p className="auth-security-note">
            <Icon name="shield" size={15} />
            Authorized council personnel only. Keep your credentials private.
          </p>
        </div>
      </div>
    </div>
  );
}