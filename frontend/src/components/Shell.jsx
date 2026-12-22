import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Dropdown } from 'react-bootstrap';
import { Avatar, Icon } from './ui';

const navGroups = [
  {
    label: 'Overview',
    items: [{ to: '/', label: 'Dashboard', icon: 'dashboard', end: true }],
  },
  {
    label: 'Operations',
    items: [
      { to: '/applications', label: 'Applications', icon: 'applications' },
      { to: '/permits', label: 'Permits', icon: 'permits' },
      { to: '/sites', label: 'Sites', icon: 'sites' },
      { to: '/inspections', label: 'Inspections', icon: 'inspections' },
      { to: '/stages', label: 'Stages', icon: 'stages' },
      { to: '/case-notes', label: 'Case Notes', icon: 'notes' },
    ],
  },
  {
    label: 'Council',
    items: [
      { to: '/committees', label: 'Committees', icon: 'committees' },
      { to: '/fee-schedules', label: 'Fee Schedules', icon: 'fees' },
      { to: '/applicants', label: 'Applicants', icon: 'applicants' },
      { to: '/documents', label: 'Documents', icon: 'documents' },
    ],
  },
  {
    label: 'Finance',
    items: [{ to: '/payments', label: 'Payments', icon: 'payments' }],
  },
];

const formatRole = (role) =>
  role
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());

const displayName = (email) => (email ? email.split('@')[0].replace(/[._-]+/g, ' ') : 'Account');

function Sidebar({ user, onLogout, open, onClose }) {
  return (
    <aside className={`app-sidebar ${open ? 'open' : ''}`}>
      <div className="sidebar-brand">
        <Link to="/" className="brand-mark" aria-label="PACE dashboard">
          <Icon name="shield" size={22} />
        </Link>
        <div className="brand-text">
          <strong>PACE</strong>
          <span>Permit &amp; Application Council Engine</span>
        </div>
        <button type="button" className="icon-btn sidebar-close" onClick={onClose} aria-label="Close navigation">
          <Icon name="close" />
        </button>
      </div>

      <div className="sidebar-nav">
        {navGroups.map((group) => (
          <div className="nav-group" key={group.label}>
            <div className="nav-label">{group.label}</div>
            {group.items.map((item) => (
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
        ))}
      </div>

      <div className="sidebar-footer">
        <Link to="/applications/new" className="btn btn-primary sidebar-cta">
          <Icon name="plus" size={18} />
          New application
        </Link>
        <div className="sidebar-user">
          <Avatar email={user.email} size={42} />
          <div className="sidebar-user-meta">
            <strong>{displayName(user.email)}</strong>
            <span>{formatRole(user.role)}</span>
          </div>
          <button type="button" className="icon-btn" onClick={onLogout} title="Log out" aria-label="Log out">
            <Icon name="logout" />
          </button>
        </div>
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
        <span className="brand-mark small">
          <Icon name="shield" size={20} />
        </span>
        <span className="topbar-brand-text">
          <strong>PACE</strong>
          <small>Council Permits</small>
        </span>
      </Link>

      <form className="top-search" onSubmit={handleSearch} role="search">
        <Icon name="search" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search applications, permits…"
          aria-label="Search applications and permits"
        />
        {query && (
          <button type="button" className="search-clear" onClick={() => setQuery('')} aria-label="Clear search">
            <Icon name="close" size={16} />
          </button>
        )}
      </form>

      <div className="topbar-actions">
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
            <Dropdown.Item as={Link} to="/">
              <Icon name="dashboard" size={17} />
              Dashboard
            </Dropdown.Item>
            <Dropdown.Item as={Link} to="/applications">
              <Icon name="applications" size={17} />
              Applications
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