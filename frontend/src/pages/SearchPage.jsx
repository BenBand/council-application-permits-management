import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { API } from '../api';
import { EmptyState, Icon, LoadingState, PageHeader, StatusBadge } from '../components/ui';

const matches = (values, query) =>
  values.filter((value) => value !== null && value !== undefined && String(value).toLowerCase().includes(query)).length > 0;

export default function SearchPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const query = (params.get('q') || '').trim();
  const [applications, setApplications] = useState([]);
  const [permits, setPermits] = useState([]);
  const [loading, setLoading] = useState(Boolean(query));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!query) {
      setApplications([]);
      setPermits([]);
      setLoading(false);
      setError('');
      return;
    }

    let active = true;
    const token = localStorage.getItem('token');
    const lower = query.toLowerCase();

    setLoading(true);
    setError('');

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
      .catch((err) => {
        if (active) setError(err.message || 'Failed to search records');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [query]);

  const q = query.toLowerCase();

  const appResults = useMemo(
    () => applications.filter((app) => matches([app.referenceNumber, app.category, app.type, app.status, app.description], q)),
    [applications, q]
  );
  const permitResults = useMemo(
    () => permits.filter((permit) => matches([permit.permitNumber, permit.type, permit.category, permit.status, permit.expiryDate], q)),
    [permits, q]
  );

  return (
    <div className="page-content">
      <PageHeader
        title="Search"
        description={query ? `Results for “${query}”` : 'Search your applications and permits by reference, type, status, or category.'}
      >
        <Link className="btn btn-outline-social" to="/">
          <Icon name="arrow-left" size={18} />
          Dashboard
        </Link>
      </PageHeader>

      <form
        className="panel search-panel"
        onSubmit={(event) => {
          event.preventDefault();
          const value = new FormData(event.currentTarget).get('q');
          navigate(value && String(value).trim() ? `/search?q=${encodeURIComponent(String(value).trim())}` : '/search');
        }}
      >
        <div className="search-panel-icon">
          <Icon name="search" size={22} />
        </div>
        <input
          name="q"
          type="search"
          key={query}
          defaultValue={query}
          placeholder="Search applications, permits, categories, statuses…"
          aria-label="Search applications and permits"
        />
        <button type="submit" className="btn btn-primary">
          Search
        </button>
      </form>

      {error && (
        <div className="alert alert-social alert-danger" role="alert">
          <Icon name="alert" size={18} />
          {error}
        </div>
      )}

      {!query ? (
        <section className="panel">
          <EmptyState
            icon="search"
            title="Start with a reference or keyword"
            description="Try a permit number, application reference, category, or status such as approved or under review."
          >
            <div className="quick-suggestions">
              {['applications', 'permits', 'approved', 'under review', 'active'].map((term) => (
                <button key={term} type="button" className="chip" onClick={() => navigate(`/search?q=${encodeURIComponent(term)}`)}>
                  {term}
                </button>
              ))}
            </div>
          </EmptyState>
        </section>
      ) : loading ? (
        <LoadingState text="Searching records…" />
      ) : (
        <>
          <div className="result-summary">
            <span>{appResults.length} application{appResults.length === 1 ? '' : 's'}</span>
            <span>{permitResults.length} permit{permitResults.length === 1 ? '' : 's'}</span>
          </div>

          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>Applications</h2>
                <p>{appResults.length} matching application{appResults.length === 1 ? '' : 's'}</p>
              </div>
            </div>
            <div className="table-wrap">
              <table className="table app-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Category</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th className="actions-col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {appResults.length === 0 && (
                    <tr>
                      <td colSpan="5" className="table-empty">
                        No applications match that search.
                      </td>
                    </tr>
                  )}
                  {appResults.map((app) => (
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
                      <td className="actions-col">
                        <Link className="btn btn-sm btn-outline-social" to={`/applications/reference/${app.referenceNumber}`}>
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>Permits</h2>
                <p>{permitResults.length} matching permit{permitResults.length === 1 ? '' : 's'}</p>
              </div>
            </div>
            <div className="table-wrap">
              <table className="table app-table">
                <thead>
                  <tr>
                    <th>Permit</th>
                    <th>Type / category</th>
                    <th>Status</th>
                    <th>Expiry</th>
                    <th className="actions-col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {permitResults.length === 0 && (
                    <tr>
                      <td colSpan="5" className="table-empty">
                        No permits match that search.
                      </td>
                    </tr>
                  )}
                  {permitResults.map((permit) => (
                    <tr key={permit.id}>
                      <td>
                        <Link className="table-link" to={`/permits/number/${permit.permitNumber}`}>
                          {permit.permitNumber || '—'}
                        </Link>
                      </td>
                      <td>
                        {permit.type || '—'}
                        <small className="table-subtext">{permit.category || 'General'}</small>
                      </td>
                      <td>
                        <StatusBadge status={permit.status} />
                      </td>
                      <td>{permit.expiryDate || '—'}</td>
                      <td className="actions-col">
                        <Link className="btn btn-sm btn-outline-social" to={`/permits/number/${permit.permitNumber}`}>
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}