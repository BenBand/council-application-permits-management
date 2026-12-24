import React, { useState } from 'react';

export const ZAMBIA_PROVINCES = [
  { key: 'central', name: 'Central', capital: 'Kabwe', color: '#e8a87c' },
  { key: 'copperbelt', name: 'Copperbelt', capital: 'Ndola', color: '#f1c40f' },
  { key: 'eastern', name: 'Eastern', capital: 'Chipata', color: '#2ecc71' },
  { key: 'luapula', name: 'Luapula', capital: 'Mansa', color: '#e74c3c' },
  { key: 'lusaka', name: 'Lusaka', capital: 'Lusaka', color: '#3498db' },
  { key: 'muchinga', name: 'Muchinga', capital: 'Chinsali', color: '#9b59b6' },
  { key: 'northern', name: 'Northern', capital: 'Kasama', color: '#f39c12' },
  { key: 'northwestern', name: 'North-Western', capital: 'Solwezi', color: '#1abc9c' },
  { key: 'southern', name: 'Southern', capital: 'Livingstone', color: '#95a5a6' },
  { key: 'western', name: 'Western', capital: 'Mongu', color: '#34495e' },
];

export const ZAMBIA_LOCATIONS = {
  'Central': {
    townships: ['Kabwe', 'Kabulonga', 'Chitengwa', 'Maika', 'Kanyanga'],
    wards: ['Kabwe Central', 'Kabwe East', 'Kabwe West', 'Chitengwa', 'Maika'],
    constituencies: ['Kabwe Central', 'Kabwe East', 'Kabwe West', "Ng'ombe"],
    areas: ['Kabwe', 'Chitengwa', 'Maika', 'Kanyanga'],
  },
  'Copperbelt': {
    townships: ['Ndola', 'Kitwe', 'Chingola', 'Mufulira', 'Luanshya'],
    wards: ['Ndola Central', 'Nkana', 'Chamboli', 'Kitwe Central', 'Parklands'],
    constituencies: ['Ndola Central', 'Nkana', 'Chamboli', 'Kitwe Central', 'Parklands'],
    areas: ['Ndola', 'Kitwe', 'Chingola', 'Mufulira', 'Luanshya'],
  },
  'Eastern': {
    townships: ['Chipata', 'Lundazi', 'Petauke', 'Katete', 'Munbei'],
    wards: ['Chipata Central', 'Lundazi', 'Petauke', 'Katete'],
    constituencies: ['Chipata Central', 'Lundazi', 'Petauke', 'Katete'],
    areas: ['Chipata', 'Lundazi', 'Petauke', 'Katete'],
  },
  'Luapula': {
    townships: ['Mansa', 'Kawambwa', 'Samfya', 'Chiengi', 'Nchelenge'],
    wards: ['Mansa Central', 'Kawambwa', 'Samfya', 'Chiengi'],
    constituencies: ['Mansa Central', 'Kawambwa', 'Samfya', 'Chiengi'],
    areas: ['Mansa', 'Kawambwa', 'Samfya', 'Chiengi'],
  },
  'Lusaka': {
    townships: ['Lusaka', 'Kabulonga', 'Chilenje', 'Cairo', 'Mtendere', 'Kwacha'],
    wards: ['Lusaka Central', 'Lusaka East', 'Lusaka West', 'Kabulonga', 'Chilenje'],
    constituencies: ['Lusaka Central', 'Lusaka East', 'Lusaka West', 'Kabulonga', 'Chilenje'],
    areas: ['Lusaka', 'Kabulonga', 'Chilenje', 'Cairo', 'Mtendere', 'Kwacha'],
  },
  'Muchinga': {
    townships: ['Chinsali', 'Mpika', 'Isoka', 'Lavushimanda'],
    wards: ['Chinsali Central', 'Mpika', 'Isoka', 'Lavushimanda'],
    constituencies: ['Chinsali Central', 'Mpika', 'Isoka', 'Lavushimanda'],
    areas: ['Chinsali', 'Mpika', 'Isoka', 'Lavushimanda'],
  },
  'Northern': {
    townships: ['Kasama', 'Mbala', 'Mpulungu', 'Chilubi', 'Luwingu'],
    wards: ['Kasama Central', 'Mbala', 'Mpulungu', 'Luwingu'],
    constituencies: ['Kasama Central', 'Mbala', 'Mpulungu', 'Luwingu'],
    areas: ['Kasama', 'Mbala', 'Mpulungu', 'Luwingu'],
  },
  'North-Western': {
    townships: ['Solwezi', 'Mufumbwe', 'Kasempa', 'Mwinilunga', 'Zambezi'],
    wards: ['Solwezi Central', 'Mufumbwe', 'Kasempa', 'Mwinilunga'],
    constituencies: ['Solwezi Central', 'Mufumbwe', 'Kasempa', 'Mwinilunga'],
    areas: ['Solwezi', 'Mufumbwe', 'Kasempa', 'Mwinilunga', 'Zambezi'],
  },
  'Southern': {
    townships: ['Livingstone', 'Choma', 'Namwala', 'Monze', 'Kalomo', 'Mazabuka'],
    wards: ['Livingstone Central', 'Choma', 'Namwala', 'Monze', 'Kalomo'],
    constituencies: ['Livingstone Central', 'Choma', 'Namwala', 'Monze', 'Kalomo'],
    areas: ['Livingstone', 'Choma', 'Namwala', 'Monze', 'Kalomo', 'Mazabuka'],
  },
  'Western': {
    townships: ['Mongu', 'Senanga', 'Kaoma', 'Ikelenge'],
    wards: ['Mongu Central', 'Senanga', 'Kaoma', 'Ikelenge'],
    constituencies: ['Mongu Central', 'Senanga', 'Kaoma', 'Ikelenge'],
    areas: ['Mongu', 'Senanga', 'Kaoma', 'Ikelenge'],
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
  const [selected, setSelected] = useState(null);

  const allWards = [...new Set(Object.values(ZAMBIA_LOCATIONS).flatMap(l => l.wards || []))];
  const allTownships = [...new Set(Object.values(ZAMBIA_LOCATIONS).flatMap(l => l.townships || []))];
  const allAreas = [...new Set(Object.values(ZAMBIA_LOCATIONS).flatMap(l => l.areas || []))];
  const allConstituencies = [...new Set(Object.values(ZAMBIA_LOCATIONS).flatMap(l => l.constituencies || []))];

  const handleProvinceClick = (province) => {
    setSelected(province);
    if (onSelect) onSelect(province);
  };

  return (
    <div className="zambian-site-map-card card">
      <div className="card-body">
        <h6 className="mb-3">Zambian Site Map — Select Province</h6>
        <p className="text-muted small mb-3">Tap a province on the map to auto-fill its name, province, ward and constituency.</p>

        <div style={{ position: 'relative', width: '100%', height: 320, maxWidth: 560, margin: '0 auto 18px' }}>
          <svg width="100%" height="100%" viewBox="0 0 560 320" preserveAspectRatio="xMidYMid meet" style={{ cursor: 'default' }}>
            {/* Western */}
            <path
              d="M40 140 Q 60 100 110 90 L 130 110 Q 150 130 140 160 L 120 190 Q 90 200 60 180 L 40 150 Z"
              fill={ZAMBIA_PROVINCES.find(p => p.key === 'western').color}
              stroke="#fff" strokeWidth="2" cursor="pointer"
              onClick={() => handleProvinceClick(ZAMBIA_PROVINCES.find(p => p.key === 'western'))}
              data-province="western"
            />
            <text x="75" y="135" fontSize="11" fill="#333" textAnchor="middle" pointerEvents="none" fontWeight="600">Western</text>

            {/* North-Western */}
            <path
              d="M130 110 Q 170 70 210 80 Q 230 90 220 120 L 190 150 Q 160 160 140 160 L 130 110 Z"
              fill={ZAMBIA_PROVINCES.find(p => p.key === 'northwestern').color}
              stroke="#fff" strokeWidth="2" cursor="pointer"
              onClick={() => handleProvinceClick(ZAMBIA_PROVINCES.find(p => p.key === 'northwestern'))}
              data-province="northwestern"
            />
            <text x="175" y="105" fontSize="11" fill="#333" textAnchor="middle" pointerEvents="none" fontWeight="600">N-Western</text>

            {/* Central */}
            <path
              d="M210 80 Q 250 50 300 60 Q 320 70 310 100 L 290 130 Q 260 140 240 120 L 230 90 Q 210 80 210 80 Z"
              fill={ZAMBIA_PROVINCES.find(p => p.key === 'central').color}
              stroke="#fff" strokeWidth="2" cursor="pointer"
              onClick={() => handleProvinceClick(ZAMBIA_PROVINCES.find(p => p.key === 'central'))}
              data-province="central"
            />
            <text x="265" y="85" fontSize="11" fill="#333" textAnchor="middle" pointerEvents="none" fontWeight="600">Central</text>

            {/* Copperbelt */}
            <path
              d="M230 90 Q 270 50 320 60 Q 340 80 330 110 L 310 140 Q 280 150 260 130 L 240 110 Q 220 100 210 90 L 230 90 Z"
              fill={ZAMBIA_PROVINCES.find(p => p.key === 'copperbelt').color}
              stroke="#fff" strokeWidth="2" cursor="pointer"
              onClick={() => handleProvinceClick(ZAMBIA_PROVINCES.find(p => p.key === 'copperbelt'))}
              data-province="copperbelt"
            />
            <text x="275" y="95" fontSize="11" fill="#333" textAnchor="middle" pointerEvents="none" fontWeight="600">Copperbelt</text>

            {/* Luapula */}
            <path
              d="M310 100 Q 350 60 390 80 Q 410 100 400 130 L 380 160 Q 350 170 330 150 L 310 130 Q 300 110 310 100 Z"
              fill={ZAMBIA_PROVINCES.find(p => p.key === 'luapula').color}
              stroke="#fff" strokeWidth="2" cursor="pointer"
              onClick={() => handleProvinceClick(ZAMBIA_PROVINCES.find(p => p.key === 'luapula'))}
              data-province="luapula"
            />
            <text x="350" y="115" fontSize="11" fill="#333" textAnchor="middle" pointerEvents="none" fontWeight="600">Luapula</text>

            {/* Northern */}
            <path
              d="M330 150 Q 370 110 410 120 Q 430 140 420 170 L 400 200 Q 370 210 350 190 L 340 170 Q 330 160 330 150 Z"
              fill={ZAMBIA_PROVINCES.find(p => p.key === 'northern').color}
              stroke="#fff" strokeWidth="2" cursor="pointer"
              onClick={() => handleProvinceClick(ZAMBIA_PROVINCES.find(p => p.key === 'northern'))}
              data-province="northern"
            />
            <text x="370" y="155" fontSize="11" fill="#333" textAnchor="middle" pointerEvents="none" fontWeight="600">Northern</text>

            {/* Muchinga */}
            <path
              d="M420 120 Q 460 80 490 100 Q 510 120 500 150 L 480 180 Q 450 190 430 170 L 420 150 Q 410 130 420 120 Z"
              fill={ZAMBIA_PROVINCES.find(p => p.key === 'muchinga').color}
              stroke="#fff" strokeWidth="2" cursor="pointer"
              onClick={() => handleProvinceClick(ZAMBIA_PROVINCES.find(p => p.key === 'muchinga'))}
              data-province="muchinga"
            />
            <text x="455" y="135" fontSize="11" fill="#333" textAnchor="middle" pointerEvents="none" fontWeight="600">Muchinga</text>

            {/* Eastern */}
            <path
              d="M400 170 Q 440 130 480 150 Q 500 170 490 200 L 470 230 Q 440 240 420 220 L 410 190 Q 400 180 400 170 Z"
              fill={ZAMBIA_PROVINCES.find(p => p.key === 'eastern').color}
              stroke="#fff" strokeWidth="2" cursor="pointer"
              onClick={() => handleProvinceClick(ZAMBIA_PROVINCES.find(p => p.key === 'eastern'))}
              data-province="eastern"
            />
            <text x="440" y="185" fontSize="11" fill="#333" textAnchor="middle" pointerEvents="none" fontWeight="600">Eastern</text>

            {/* Lusaka */}
            <path
              d="M260 120 Q 300 80 340 90 Q 360 110 350 140 L 330 170 Q 300 180 270 160 L 250 140 Q 240 130 250 120 Z"
              fill={ZAMBIA_PROVINCES.find(p => p.key === 'lusaka').color}
              stroke="#fff" strokeWidth="2" cursor="pointer"
              onClick={() => handleProvinceClick(ZAMBIA_PROVINCES.find(p => p.key === 'lusaka'))}
              data-province="lusaka"
            />
            <text x="300" y="130" fontSize="11" fill="#fff" textAnchor="middle" pointerEvents="none" fontWeight="600">Lusaka</text>

            {/* Southern */}
            <path
              d="M140 160 Q 180 200 220 210 Q 250 220 260 190 L 240 160 Q 210 150 180 150 L 160 160 Q 140 170 140 160 Z"
              fill={ZAMBIA_PROVINCES.find(p => p.key === 'southern').color}
              stroke="#fff" strokeWidth="2" cursor="pointer"
              onClick={() => handleProvinceClick(ZAMBIA_PROVINCES.find(p => p.key === 'southern'))}
              data-province="southern"
            />
            <text x="200" y="175" fontSize="11" fill="#333" textAnchor="middle" pointerEvents="none" fontWeight="600">Southern</text>

            {/* Lake / divider line */}
            <path d="M130 190 Q 150 210 180 200 Q 210 190 240 200 Q 270 210 300 200" stroke="#bdc3c7" strokeWidth="2" fill="none" strokeDasharray="6 4" />
            <text x="215" y="215" fontSize="11" fill="#7f8c8d" textAnchor="middle">Lake Kariba / Kafue</text>

            {/* Roads */}
            <path d="M40 150 Q 120 140 200 130 Q 280 120 360 140 Q 440 160 520 150" stroke="#95a5a6" strokeWidth="2" fill="none" strokeDasharray="8 4" />
            <path d="M200 60 Q 220 120 240 180 Q 260 240 280 300" stroke="#95a5a6" strokeWidth="2" fill="none" strokeDasharray="8 4" />
            <path d="M100 80 Q 180 100 260 120 Q 340 140 420 160" stroke="#bdc3c7" strokeWidth="1.5" fill="none" />
            <text x="280" y="115" fontSize="9" fill="#7f8c8d" textAnchor="middle">Great North Rd</text>
            <text x="250" y="150" fontSize="9" fill="#7f8c8d" textAnchor="middle">Great East Rd</text>
          </svg>
        </div>

        <div style={{ width: '100%', display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 12 }}>
          {ZAMBIA_PROVINCES.map(p => (
            <span key={p.key} style={{ fontSize: 13, padding: '6px 14px', borderRadius: 16, background: selected?.key === p.key ? p.color : '#f8f9fa', color: selected?.key === p.key ? '#fff' : '#444', fontWeight: 600, border: `1px solid ${p.color}`, cursor: 'pointer', onClick: () => handleProvinceClick(p), lineHeight: 1.2, whiteSpace: 'nowrap' }}>{p.name}</span>
          ))}
        </div>

        {selected && (
          <div className="alert alert-info mt-3">
            <strong>Selected:</strong> {selected.name} &nbsp;|&nbsp; Capital: {selected.capital} &nbsp;|&nbsp; Province: {selected.name}
            <br />
            <small>Ward / Constituency will be recorded as: {selected.name} District</small>
          </div>
        )}

        {/* Manual Entry Form */}
        <div className="site-map-manual-entry card">
          <div className="card-body">
            <h6 className="mb-3">Add Site Details Manually</h6>
            <p className="text-muted small mb-3">If the map does not show your area, enter the details below.</p>
            <form className="row g-3" onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              const data = {
                area: formData.get('area') || '',
                province: formData.get('province') || '',
                ward: formData.get('ward') || '',
                township: formData.get('township') || '',
                zone: formData.get('zone') || '',
                constituency: formData.get('constituency') || '',
              };
              if (onSelect) onSelect(data);
            }}>
              <div className="col-md-4">
                <OtherField id="area" label="Area / Place Name" options={allAreas} placeholder="Select area…" />
              </div>
              <div className="col-md-4">
                <OtherField id="province" label="Province" options={ZAMBIA_PROVINCES.map(p => p.name)} placeholder="Select province…" />
              </div>
              <div className="col-md-4">
                <OtherField id="ward" label="Ward" options={allWards} placeholder="Select ward…" />
              </div>
              <div className="col-md-4">
                <OtherField id="township" label="Township" options={allTownships} placeholder="Select township…" />
              </div>
              <div className="col-md-4">
                <OtherField id="zone" label="Zone" options={['Zone A', 'Zone B', 'Zone C', 'Zone D', 'Zone E']} placeholder="Select zone…" />
              </div>
              <div className="col-md-4">
                <OtherField id="constituency" label="Constituency" options={allConstituencies} placeholder="Select constituency…" />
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
