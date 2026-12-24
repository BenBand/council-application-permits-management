import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

export const ZAMBIA_PROVINCES = [{ key: 'lusaka', name: 'Lusaka', capital: 'Lusaka', color: '#3498db' }];

export const ZAMBIA_LOCATIONS = {
  'Lusaka': {
    townships: ['Lusaka', 'Kabulonga', 'Chilenje', 'Cairo', 'Mtendere', 'Kwacha', 'Roma', 'Woodlands'],
    wards: ['Lusaka Central', 'Lusaka East', 'Lusaka West', 'Kabulonga', 'Chilenje', 'Mtendere'],
    constituencies: ['Lusaka Central', 'Lusaka East', 'Lusaka West', 'Kabulonga', 'Chilenje'],
    areas: ['Lusaka', 'Kabulonga', 'Chilenje', 'Cairo', 'Mtendere', 'Kwacha', 'Roma', 'Woodlands'],
  },
};

const OtherField = ({ id, label, value, other, options, placeholder = 'Select…', required = false }) => {
  const [selected, setSelected] = useState(value || '');
  const [manual, setManual] = useState(value === '__other__' ? (other || '') : '');
  const isOther = selected === '__other__';
  return (
    <div>
      <label className="form-label">{label}{required && <span className="form-required"> *</span>}</label>
      <select id={id} className="form-select" value={isOther ? '__other__' : selected}
        onChange={(e) => {
          const v = e.target.value;
          setSelected(v);
          if (v !== '__other__') setManual('');
        }}
        required={!isOther && required}>
        <option value="">{placeholder}</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
        <option value="__other__">Others…</option>
      </select>
      {isOther && (
        <input className="form-control mt-2" value={manual} placeholder={`Type ${label.toLowerCase()}`} onChange={(e) => setManual(e.target.value)} />
      )}
      <input type="hidden" name={id} value={isOther ? manual : selected} />
    </div>
  );
};

const ClickHandler = ({ onPick }) => {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
};

const ZAMBIAN_SITE_MAP = ({ onSelect }) => {
  const [marker, setMarker] = useState(null);

  const handlePick = (pos) => {
    setMarker(pos);
    if (onSelect) onSelect({ name: 'Lusaka', province: 'Lusaka', capital: 'Lusaka', lat: pos.lat, lng: pos.lng });
  };

  return (
    <div className="zambian-site-map-card card">
      <div className="card-body">
        <h6 className="mb-3">Lusaka Site Map</h6>
        <p className="text-muted small mb-3">Click on the map to auto-fill location details for Lusaka.</p>
        <div style={{ width: '100%', height: 360, borderRadius: 16, overflow: 'hidden', marginBottom: 18, boxShadow: '0 8px 24px rgba(0,0,0,.08)' }}>
          <MapContainer center={[-15.3875, 28.3228]} zoom={12} style={{ width: '100%', height: '100%' }}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap contributors' />
            <ClickHandler onPick={handlePick} />
            {marker && <Marker position={[marker.lat, marker.lng]} />}
          </MapContainer>
        </div>
        <div style={{ width: '100%', display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 12, marginBottom: 20 }}>
          <span style={{ fontSize: 13, padding: '6px 14px', borderRadius: 16, background: '#3498db', color: '#fff', fontWeight: 600, border: '1px solid #3498db', whiteSpace: 'nowrap' }}>Lusaka</span>
        </div>
        {marker && (
          <div className="alert alert-info mt-3">
            <strong>Selected:</strong> Lusaka &nbsp;|&nbsp; Lat: {marker.lat.toFixed(5)}, Lng: {marker.lng.toFixed(5)}
          </div>
        )}

        <div className="site-map-manual-entry card">
          <div className="card-body">
            <h6 className="mb-3">Add Site Details Manually</h6>
            <p className="text-muted small mb-3">If the map does not show your area, enter the details below.</p>
            <form className="row g-3" onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              const data = {
                area: formData.get('area') || '',
                province: 'Lusaka',
                ward: formData.get('ward') || '',
                township: formData.get('township') || '',
                zone: formData.get('zone') || '',
                constituency: formData.get('constituency') || '',
              };
              if (onSelect) onSelect(data);
            }}>
              <div className="col-md-4">
                <OtherField id="area" label="Area / Place Name" options={ZAMBIA_LOCATIONS.Lusaka.areas} placeholder="Select area…" />
              </div>
              <div className="col-md-4">
                <OtherField id="ward" label="Ward" options={ZAMBIA_LOCATIONS.Lusaka.wards} placeholder="Select ward…" />
              </div>
              <div className="col-md-4">
                <OtherField id="township" label="Township" options={ZAMBIA_LOCATIONS.Lusaka.townships} placeholder="Select township…" />
              </div>
              <div className="col-md-4">
                <OtherField id="zone" label="Zone" options={['Zone A', 'Zone B', 'Zone C', 'Zone D', 'Zone E']} placeholder="Select zone…" />
              </div>
              <div className="col-md-4">
                <OtherField id="constituency" label="Constituency" options={ZAMBIA_LOCATIONS.Lusaka.constituencies} placeholder="Select constituency…" />
              </div>
              <div className="col-12">
                <button type="submit" className="btn btn-primary w-100">Use These Details</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ZAMBIAN_SITE_MAP;
