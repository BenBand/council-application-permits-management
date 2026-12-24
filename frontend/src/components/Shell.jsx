import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Dropdown } from 'react-bootstrap';
import { Avatar, Icon } from './ui';
import { canAccess, ROLE_LABELS } from '../lib/roleAccess';

const NAV_BY_ROLE = {
  applicant: [
    {
      label: 'Overview',
      items: [{ to: '/', label: 'Dashboard', icon: 'dashboard', end: true }],
    },
    {
      label: 'My Applications',
      items: [
        { to: '/applications', label: 'Applications', icon: 'applications' },
        { to: '/permits', label: 'Permits', icon: 'permits' },
        { to: '/documents', label: 'My Documents', icon: 'documents' },
        { to: '/payments', label: 'Payments', icon: 'payments' },
      ],
    },
    {
      label: 'Search',
      items: [{ to: '/search', label: 'Search', icon: 'search' }],
    },
  ],
  clerk: [
    {
      label: 'Overview',
      items: [{ to: '/clerk/inbox', label: 'Inbox', icon: 'dashboard', end: true }],
    },
    {
      label: 'Operations',
      items: [
        { to: '/applications', label: 'Applications', icon: 'applications' },
        { to: '/permits', label: 'Permits', icon: 'permits' },
        { to: '/inspections', label: 'Inspections', icon: 'inspections' },
        { to: '/documents', label: 'Documents', icon: 'documents' },
        { to: '/applicants', label: 'Applicants', icon: 'applicants' },
        { to: '/payments', label: 'Payments (view only)', icon: 'payments' },
      ],
    },
    {
      label: 'Search',
      items: [{ to: '/search', label: 'Search', icon: 'search' }],
    },
  ],
  planner: [
    {
      label: 'Overview',
      items: [{ to: '/dashboard', label: 'Dashboard', icon: 'dashboard', end: true }],
    },
    {
      label: 'Operations',
      items: [
        { to: '/applications', label: 'Applications', icon: 'applications' },
        { to: '/permits', label: 'Permits', icon: 'permits' },
        { to: '/inspections', label: 'Inspections', icon: 'inspections' },
        { to: '/documents', label: 'Documents', icon: 'documents' },
      ],
    },
    {
      label: 'Search',
      items: [{ to: '/search', label: 'Search', icon: 'search' }],
    },
  ],
  director: [
    {
      label: 'Overview',
      items: [{ to: '/director/dashboard', label: 'Dashboard', icon: 'dashboard', end: true }],
    },
    {
      label: 'Operations',
      items: [
        { to: '/applications', label: 'Applications', icon: 'applications' },
        { to: '/permits', label: 'Permits', icon: 'permits' },
        { to: '/inspections', label: 'Inspections', icon: 'inspections' },
        { to: '/stages', label: 'Stages', icon: 'stages' },
        { to: '/case-notes', label: 'Case Notes', icon: 'notes' },
        { to: '/committees', label: 'Committees', icon: 'committees' },
        { to: '/documents', label: 'Documents', icon: 'documents' },
        { to: '/applicants', label: 'Applicants', icon: 'applicants' },
        { to: '/fee-schedules', label: 'Fee Schedules', icon: 'fees' },
        { to: '/payments', label: 'Payments', icon: 'payments' },
        { to: '/audit-logs', label: 'Audit Logs', icon: 'audit' },
      ],
    },
    {
      label: 'Search',
      items: [{ to: '/search', label: 'Search', icon: 'search' }],
    },
  ],
};

const getNav = (role) => NAV_BY_ROLE[role] || NAV_BY_ROLE.applicant;

const formatRole = (role) =>
  role
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());

const displayName = (email) => (email ? email.split('@')[0].replace(/[._-]+/g, ' ') : 'Account');

function Sidebar({ user, onLogout, open, onClose }) {
  if (!user) return null;
  return (
    <aside className={`app-sidebar ${open ? 'open' : ''}`}>
      <div className="sidebar-mobile-head">
        <span>Menu</span>
        <button type="button" className="icon-btn sidebar-close" onClick={onClose} aria-label="Close navigation">
          <Icon name="close" />
        </button>
      </div>

      <div className="sidebar-nav">
        {getNav(user.role)
          .map((group) => {
            const items = group.items.filter((item) => canAccess(user.role, item.to));
            if (items.length === 0) return null;
            return (
              <div className="nav-group" key={group.label}>
                <div className="nav-label">{group.label}</div>
                {items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onClose}
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  >
                    <Icon name={item.icon} />
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </div>
            );
          })
          .filter(Boolean)}
      </div>

      <div className="sidebar-footer">
      </div>
    </aside>
  );
}

function Topbar({ user, onLogout, onMenuClick }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const handleSearch = (event) => {
    event.preventDefault();
    const term = query.trim();
    navigate(term ? `/search?q=${encodeURIComponent(term)}` : '/search');
  };

  return (
    <header className="app-topbar">
      <button type="button" className="icon-btn menu-toggle" onClick={onMenuClick} aria-label="Open navigation">
        <Icon name="menu" />
      </button>

      <Link to="/" className="topbar-brand">
        <span className="brand-mark">
          <Icon name="shield" size={22} />
        </span>
        <span className="topbar-brand-text">
          <strong>PACE</strong>
          <small>Permit &amp; Application Council Engine</small>
        </span>
      </Link>

      <form className="top-search" onSubmit={handleSearch} role="search" style={{ minWidth: 0 }}>
        <Icon name="search" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search applications, permits…"
          aria-label="Search applications and permits"
          style={{ minWidth: 0 }}
        />
        {query && (
          <button type="button" className="search-clear" onClick={() => setQuery('')} aria-label="Clear search">
            <Icon name="close" size={16} />
          </button>
        )}
      </form>

      <div className="topbar-actions" style={{ minWidth: 0, flexShrink: 0 }}>
        <Dropdown align="end">
          <Dropdown.Toggle className="profile-toggle" id="profile-toggle">
            <Avatar email={user.email} size={38} />
            <span className="profile-meta">
              <strong>{displayName(user.email)}</strong>
              <small>{formatRole(user.role)}</small>
            </span>
            <Icon name="chevron-down" className="profile-chevron" />
          </Dropdown.Toggle>
          <Dropdown.Menu>
            <Dropdown.Item onClick={() => navigate('/profile')}>
              <Icon name="applications" size={17} />
              My Profile
            </Dropdown.Item>
            <Dropdown.Divider />
            <Dropdown.Item className="text-danger" onClick={onLogout}>
              <Icon name="logout" size={17} />
              Log out
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      </div>
    </header>
  );
}

export const Shell = ({ user, onLogout }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  return (
    <div className="app-shell">
      {sidebarOpen && <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} aria-hidden="true" />}
      <Sidebar user={user} onLogout={onLogout} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="app-main">
        <Topbar user={user} onLogout={onLogout} onMenuClick={() => setSidebarOpen(true)} />
        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};