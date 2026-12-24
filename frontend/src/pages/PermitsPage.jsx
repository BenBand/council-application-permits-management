import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Modal } from 'react-bootstrap';
import { API } from '../api';
import { EmptyState, Icon, LoadingState, PageHeader, StatusBadge } from '../components/ui';
import { useSession } from '../App';
import { canAccess } from '../lib/roleAccess';
import ZambianSiteMap from '../components/zambian-site-map';

const emptyPermit = {
  permitNumber: '',
  type: '',
  category: '',
  status: 'active',
  expiryDate: '',
  siteId: '',
  applicantId: '',
  applicationId: '',
  area: '',
  province: '',
  zone: '',
  constituency: '',
};

export default function PermitsPage() {
  const { user } = useSession();
  const [permits, setPermits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyPermit);
  const [saving, setSaving] = useState(false);
  const [applicants, setApplicants] = useState([]);
  const [sites, setSites] = useState([]);
  const [applications, setApplications] = useState([]);
  const [mapSelected, setMapSelected] = useState(null);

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
    } finally {
      setLoading(false);
    }
  };

  const loadOptions = async () => {
    const token = localStorage.getItem('token');
    const headers = { Authorization: `Bearer ${token}` };
    const [aRes, sRes, appRes] = await Promise.all([
      fetch(`${API}/applicants`, { headers }),
      fetch(`${API}/sites`, { headers }),
      fetch(`${API}/applications`, { headers }),
    ]);
    if (aRes.ok) {
      const data = await aRes.json();
      setApplicants(Array.isArray(data) ? data.filter((item) => item && item.id) : []);
    }
    if (sRes.ok) {
      const data = await sRes.json();
      setSites(Array.isArray(data) ? data.filter((item) => item && item.id) : []);
    }
    if (appRes.ok) {
      const data = await appRes.json();
      setApplications(Array.isArray(data) ? data.filter((item) => item && item.id) : []);
    }
  };

  useEffect(() => {
    load();
    loadOptions();
  }, []);

  const update = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleMapSelect = (data) => {
    setMapSelected(data);
    setForm(prev => ({
      ...prev,
      area: data.area || data.name || '',
      province: data.province || data.name || '',
      zone: data.zone || '',
      constituency: data.constituency || '',
    }));
  };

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
          permitNumber: form.permitNumber,
          type: form.type,
          category: form.category,
          status: form.status,
          expiryDate: form.expiryDate || null,
          siteId: form.siteId || null,
          applicantId: form.applicantId || null,
          applicationId: form.applicationId || null,
          area: form.area || null,
          province: form.province || null,
          zone: form.zone || null,
          constituency: form.constituency || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to create permit');
      setShowModal(false);
      setForm(emptyPermit);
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

      <PageHeader
        title="Permits"
        description="Manage issued permits, statuses, expiry dates, and supporting records."
      >
        {canAccess(user.role, '/applicants/new') && (
          <button type="button" className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Icon name="plus" size={18} />
            New permit
          </button>
        )}
      </PageHeader>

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
                  <th>Permit number</th>
                  <th>Type / category</th>
                  <th>Status</th>
                  <th>Expiry</th>
                  <th>Linked record</th>
                  <th className="actions-col">Actions</th>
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
                    <td>
                      <StatusBadge status={permit.status} />
                    </td>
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
                        <Link className="btn btn-sm btn-outline-social" to={`/permits/number/${permit.permitNumber}`}>
                          View
                        </Link>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-social"
                          onClick={() => toggleStatus(permit)}
                        >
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

      <Modal show={showModal} onHide={() => setShowModal(false)} centered backdrop="static">
        <Modal.Header closeButton>
          <Modal.Title>New permit</Modal.Title>
        </Modal.Header>
        <form onSubmit={handleCreate}>
          <Modal.Body>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="permit-number">Permit number *</label>
                <input id="permit-number" className="form-control" value={form.permitNumber} onChange={update('permitNumber')} required placeholder="e.g. PMT-2026-001" />
              </div>
              <div className="form-group">
                <label htmlFor="permit-status">Status</label>
                <select id="permit-status" className="form-select" value={form.status} onChange={update('status')}>
                  <option value="active">Active</option>
                  <option value="expired">Expired</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="permit-type">Type</label>
                <input id="permit-type" className="form-control" value={form.type} onChange={update('type')} placeholder="e.g. Operating" />
              </div>
              <div className="form-group">
                <label htmlFor="permit-category">Category</label>
                <input id="permit-category" className="form-control" value={form.category} onChange={update('category')} placeholder="e.g. Trade" />
              </div>
              <div className="form-group">
                <label htmlFor="permit-expiry">Expiry date</label>
                <input id="permit-expiry" type="date" className="form-control" value={form.expiryDate} onChange={update('expiryDate')} />
              </div>
              <div className="form-group">
                <label htmlFor="permit-application">Application</label>
                <select id="permit-application" className="form-select" value={form.applicationId} onChange={update('applicationId')}>
                  <option value="">No application / not linked</option>
                  {applications.map((app) => (
                    <option key={app.id} value={app.id}>
                      {app.referenceNumber}{app.category ? ` · ${app.category}` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="permit-site">Site *</label>
                <select id="permit-site" className="form-select" value={form.siteId} onChange={update('siteId')} required>
                  <option value="">Select a site…</option>
                  {sites.map((site) => (
                    <option key={site.id} value={site.id}>
                      {site.name}{site.type ? ` · ${site.type}` : ''}{site.ward ? ` · ${site.ward}` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="permit-applicant">Applicant *</label>
                <select id="permit-applicant" className="form-select" value={form.applicantId} onChange={update('applicantId')} required>
                  <option value="">Select an applicant…</option>
                  {applicants.map((applicant) => (
                    <option key={applicant.id} value={applicant.id}>
                      {applicant.fullName}{applicant.phoneNumber ? ` · ${applicant.phoneNumber}` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <hr className="my-3" />
            <div className="zambian-map-section p-3 border rounded bg-light">
              <ZambianSiteMap onSelect={handleMapSelect} />
              {mapSelected && <div className="alert alert-success mt-2"><Icon name="map-pin" size={16} /> Map selected <strong>{mapSelected.name || mapSelected.area}</strong> — Province: <strong>{mapSelected.province}</strong>, Ward: <strong>{mapSelected.ward}</strong>, Zone: <strong>{mapSelected.zone}</strong>, Constituency: <strong>{mapSelected.constituency}</strong></div>}
              <div className="row g-2 mt-2">
                <div className="col-md-3"><label className="form-label small">Area / Place</label><input id="permit-area" className="form-control form-control-sm" value={form.area} onChange={update('area')} /></div>
                <div className="col-md-3"><label className="form-label small">Province</label><input id="permit-province" className="form-control form-control-sm" value={form.province} onChange={update('province')} /></div>
                <div className="col-md-3"><label className="form-label small">Zone</label><input id="permit-zone" className="form-control form-control-sm" value={form.zone} onChange={update('zone')} /></div>
                <div className="col-md-3"><label className="form-label small">Constituency</label><input id="permit-constituency" className="form-control form-control-sm" value={form.constituency} onChange={update('constituency')} /></div>
              </div>
            </div>
          </Modal.Body>
          <Modal.Footer>
            <button type="button" className="btn btn-outline-social" onClick={() => setShowModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <span className="spinner spinner-light" /> : <><Icon name="plus" size={18} /> Create permit</>}
            </button>
          </Modal.Footer>
        </form>
      </Modal>
    </div>
  );
}