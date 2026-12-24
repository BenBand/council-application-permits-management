import React, { useState } from 'react';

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
  const [manual, setManual] = useState(value === '__other__' ? other : '');
  const isOther = value === '__other__';
  return (
    <div>
      <label className="form-label">{label}{required && <span className="form-required"> *</span>}</label>
      <select id={id} className="form-select" value={isOther ? '__other__' : value}
        onChange={(e) => {
          const v = e.target.value;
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
      <input type="hidden" name={id} value={isOther ? manual : value} />
    </div>
  );
};

const ZAMBIAN_SITE_MAP = ({ onSelect }) => {
  const [selected, setSelected] = useState(ZAMBIA_PROVINCES[0]);

  const handleProvinceClick = (province) => {
    setSelected(province);
    if (onSelect) onSelect(province);
  };

  return (
    <div className="zambian-site-map-card card">
      <div className="card-body">
        <h6 className="mb-3">Lusaka Site Map</h6>
        <p className="text-muted small mb-3">Tap Lusaka on the map to auto-fill its details.</p>
        <div style={{ position: 'relative', width: '100%', height: 320, maxWidth: 560, margin: '0 auto 18px', borderRadius: 16, overflow: 'hidden', background: 'linear-gradient(135deg,#eef2f7,#dbeafe)', boxShadow: '0 8px 24px rgba(0,0,0,.08)' }}>
          <svg width="100%" height="100%" viewBox="0 0 560 320" preserveAspectRatio="xMidYMid meet" style={{ cursor: 'default' }}>
            <path
              d="M260 120 Q 300 80 340 90 Q 360 110 350 140 L 330 170 Q 300 180 270 160 L 250 140 Q 240 130 250 120 Z"
              fill="#3498db" stroke="#fff" strokeWidth="2" cursor="pointer"
              onClick={() => handleProvinceClick(ZAMBIA_PROVINCES[0])}
            />
            <text x="300" y="130" fontSize="14" fill="#fff" textAnchor="middle" pointerEvents="none" fontWeight="600">Lusaka</text>
          </svg>
        </div>
        <div style={{ width: '100%', display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 12, marginBottom: 20 }}>
          <span style={{ fontSize: 13, padding: '6px 14px', borderRadius: 16, background: '#3498db', color: '#fff', fontWeight: 600, border: '1px solid #3498db', cursor: 'pointer', onClick: () => handleProvinceClick(ZAMBIA_PROVINCES[0]), lineHeight: 1.2, whiteSpace: 'nowrap', boxShadow: '0 2px 6px rgba(0,0,0,.2)' }}>Lusaka</span>
        </div>
        {selected && (
          <div className="alert alert-info mt-3">
            <strong>Selected:</strong> {selected.name} &nbsp;|&nbsp; Capital: {selected.capital}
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
