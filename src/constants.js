import L from 'leaflet';

export const API_BASE = (process.env.REACT_APP_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
export const DEFAULT_COORDS = [-24.6282, 25.9231]; // Gaborone

export const customMarker = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

export const providerCurrentMarker = new L.DivIcon({
  className: 'yango-provider-pin',
  html: `<div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
    <span style="position:absolute;width:36px;height:36px;border-radius:9999px;background:rgba(59,130,246,0.32);animation:radarPulse 1.8s infinite;"></span>
    <span style="position:relative;width:28px;height:28px;border-radius:9999px;background:#2563eb;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;font-size:14px;">📍</span>
  </div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 18]
});

export const graduateLiveMarker = new L.DivIcon({
  className: 'yango-graduate-pin',
  html: `<div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
    <span style="position:absolute;width:36px;height:36px;border-radius:9999px;background:rgba(16,185,129,0.35);animation:radarPulse 1.6s infinite;"></span>
    <span style="position:relative;width:28px;height:28px;border-radius:9999px;background:#10b981;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;font-size:14px;">🎓</span>
  </div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 18]
});

export const calculateDistanceKm = (lat1, lng1, lat2, lng2) => {
  if ([lat1, lng1, lat2, lng2].some((v) => typeof v !== 'number' || Number.isNaN(v))) return null;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

export const estimateEtaMinutes = (km) => {
  if (km === null || km === undefined) return null;
  // ~35 km/h urban Gaborone average speed + 2 min prep
  return Math.max(2, Math.round((km / 35) * 60 + 2));
};

export const formatTimeAgo = (dateStr) => {
  if (!dateStr) return 'Active';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000));
  if (diffSec < 45) return 'Live just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
};

export const CATEGORIES = [
  'Civil & Structural Engineer',
  'Electrical Engineer',
  'Mechanical Engineer',
  'Software & Data Grad',
  'Quantity Surveyor / BOQ',
  'Architect / CAD Drafter',
  'Solar & Renewable Tech',
  'Builder / Mason',
  'Plumber',
  'Electrician',
  'Carpenter & Welder',
  'Tutor & Research Assistant',
  'General Piece-Job / Handyman',
  'Other'
];

export const TALENT_TYPE_LABELS = {
  graduate: 'University Graduate',
  postgraduate: 'Post-Graduate',
  engineer: 'Engineer',
  builder: 'Builder / Construction',
  tradesperson: 'Tradesperson',
  other: 'Specialist'
};

export const AVAILABILITY_LABELS = {
  immediate: 'Available Today',
  weekends: 'Weekends / Off-Hours',
  short_term: 'Short-Term Projects',
  remote_only: 'Remote Digital Tasks'
};

export const WORK_MODE_LABELS = {
  onsite: 'On-Site',
  remote: 'Remote',
  hybrid: 'On-Site & Remote'
};

export const GIG_TYPE_LABELS = {
  piece_job: 'Quick Piece Job',
  weekend_gig: 'Weekend / Time-Off Gig',
  short_term: 'Short-Term Contract',
  micro_internship: 'Micro-Internship'
};

export const JOB_TEMPLATES = [
  {
    label: 'CAD Drawing / BOQ Check',
    title: '2D/3D CAD Drafting & Bill of Quantities (BOQ) Review',
    category: 'Architect / CAD Drafter',
    gigType: 'piece_job',
    targetTalent: 'graduate',
    budget: 850,
    budgetType: 'fixed',
    duration: '1-3 Days',
    workMode: 'hybrid',
    skillsRequired: 'AutoCAD, BOQ, Technical Drawing',
    isTryBeforeHire: false,
    description: 'Need an engineering or architecture graduate to review site measurements, produce clean CAD drawings, and compile a material BOQ estimate.'
  },
  {
    label: 'Solar Backup Sizing & Wiring',
    title: 'Home Solar PV Sizing & Inverter Installation Support',
    category: 'Solar & Renewable Tech',
    gigType: 'piece_job',
    targetTalent: 'engineer',
    budget: 1500,
    budgetType: 'fixed',
    duration: '1-2 Days',
    workMode: 'onsite',
    skillsRequired: 'Solar PV, Inverter Sizing, Electrical Safety',
    isTryBeforeHire: false,
    description: 'Looking for an electrical graduate or technician for a short 1-2 day job to size load requirements and assist with inverter/battery setup.'
  },
  {
    label: '2-Day Paving / Masonry Fix',
    title: 'Courtyard Paving & Boundary Wall Plastering Piece Job',
    category: 'Builder / Mason',
    gigType: 'weekend_gig',
    targetTalent: 'builder',
    budget: 1200,
    budgetType: 'fixed',
    duration: 'Weekend (2 Days)',
    workMode: 'onsite',
    skillsRequired: 'Masonry, Paving, Plastering',
    isTryBeforeHire: false,
    description: 'Need an available builder/mason for a quick 2-day piece job repairing boundary wall plaster and relaying paving bricks. Materials provided on site.'
  },
  {
    label: 'Data Analysis / Python Script',
    title: 'Data Cleaning, Analysis & Reporting Micro-Internship',
    category: 'Software & Data Grad',
    gigType: 'micro_internship',
    targetTalent: 'postgraduate',
    budget: 1100,
    budgetType: 'fixed',
    duration: '3-5 Days',
    workMode: 'remote',
    skillsRequired: 'Python, Excel, Data Visualization, Report Writing',
    isTryBeforeHire: true,
    description: 'Short-term remote task for a computer science, stats, or engineering post-graduate to clean operational spreadsheets and produce a summary dashboard. Top performers considered for contract extension.'
  },
  {
    label: 'Half-Day Plumbing / Electrical',
    title: 'Quick Fault Diagnosis & Pipe / Socket Repair',
    category: 'Plumber',
    gigType: 'piece_job',
    targetTalent: 'any',
    budget: 450,
    budgetType: 'fixed',
    duration: 'Half-Day (4 hrs)',
    workMode: 'onsite',
    skillsRequired: 'Fault Finding, Maintenance, Repairs',
    isTryBeforeHire: false,
    description: 'Immediate half-day piece job to inspect and fix a leaking sink trap and replace two faulty wall outlets.'
  }
];
