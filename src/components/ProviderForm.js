import React from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { GlassCard, Input, Select, Textarea, Button } from './ui';
import { CATEGORIES, customMarker, DEFAULT_COORDS } from '../constants';

function LocationPicker({ position, setPosition }) {
  useMapEvents({
    click(e) {
      setPosition([e.latlng.lat, e.latlng.lng]);
    }
  });
  return position ? <Marker position={position} icon={customMarker} /> : null;
}

export default function ProviderForm({
  isEdit,
  formState,
  setFormState,
  onImageUpload,
  onSubmit,
  onCancel
}) {
  const updateField = (field, value) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
  };

  const addCapstone = () => {
    updateField('capstoneProjects', [
      ...(formState.capstoneProjects || []),
      { title: '', tools: '', summary: '', link: '' }
    ]);
  };

  const updateCapstone = (idx, key, val) => {
    const next = [...(formState.capstoneProjects || [])];
    next[idx] = { ...next[idx], [key]: val };
    updateField('capstoneProjects', next);
  };

  const removeCapstone = (idx) => {
    updateField(
      'capstoneProjects',
      (formState.capstoneProjects || []).filter((_, i) => i !== idx)
    );
  };

  const addPackage = () => {
    updateField('servicePackages', [
      ...(formState.servicePackages || []),
      { title: '', price: '', turnaround: '2 Days', description: '' }
    ]);
  };

  const updatePackage = (idx, key, val) => {
    const next = [...(formState.servicePackages || [])];
    next[idx] = { ...next[idx], [key]: val };
    updateField('servicePackages', next);
  };

  const removePackage = (idx) => {
    updateField(
      'servicePackages',
      (formState.servicePackages || []).filter((_, i) => i !== idx)
    );
  };

  const useMyGps = () => {
    if (!navigator.geolocation) return alert('Geolocation is not supported by your browser.');
    navigator.geolocation.getCurrentPosition(
      (pos) => updateField('position', [pos.coords.latitude, pos.coords.longitude]),
      () => alert('Could not get your current GPS location. Please click on the map.')
    );
  };

  return (
    <div className="max-w-5xl mx-auto py-6">
      <GlassCard>
        <div className="text-center mb-8">
          <h2 className="text-3xl md:text-4xl font-black text-white mb-2">
            {isEdit ? 'Edit Freelancer / Graduate Profile' : 'Create Your Graduate / Piece-Job Profile'}
          </h2>
          <p className="text-slate-400 text-sm max-w-2xl mx-auto">
            Showcase your degree, engineering/building skills, academic capstone projects, and quick fixed-price packages so clients can hire you fast with 0% commission.
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-8">
          <div className="grid md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Full Name or Trading Name *</label>
                <Input
                  type="text"
                  placeholder="e.g. Kgosi Modise / Modise Civil & CAD"
                  value={formState.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">Talent Background *</label>
                  <Select value={formState.talentType} onChange={(e) => updateField('talentType', e.target.value)}>
                    <option value="graduate">University Graduate</option>
                    <option value="postgraduate">Post-Graduate (MSc/MEng/PhD)</option>
                    <option value="engineer">Engineer</option>
                    <option value="builder">Builder / Construction</option>
                    <option value="tradesperson">Certified Tradesperson</option>
                    <option value="other">Other Specialist</option>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">Primary Discipline *</label>
                  <Select value={formState.category} onChange={(e) => updateField('category', e.target.value)} required>
                    <option value="" disabled>Select discipline...</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">Degree / Qualification</label>
                  <Input
                    type="text"
                    placeholder="e.g. BEng Civil, Trade Cert"
                    value={formState.qualification}
                    onChange={(e) => updateField('qualification', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">University / Institution</label>
                  <Input
                    type="text"
                    placeholder="e.g. UB, BIUST, BUAN"
                    value={formState.university}
                    onChange={(e) => updateField('university', e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">Grad Year</label>
                  <Input
                    type="text"
                    placeholder="e.g. 2025"
                    value={formState.graduationYear}
                    onChange={(e) => updateField('graduationYear', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">Starting Rate (BWP)</label>
                  <Input
                    type="number"
                    min="0"
                    placeholder="e.g. 150"
                    value={formState.hourlyRate}
                    onChange={(e) => updateField('hourlyRate', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">Rate Unit</label>
                  <Select value={formState.rateType} onChange={(e) => updateField('rateType', e.target.value)}>
                    <option value="negotiable">Negotiable</option>
                    <option value="hourly">Per Hour</option>
                    <option value="daily">Per Day</option>
                    <option value="fixed">Fixed Piece-Job</option>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">Availability</label>
                  <Select value={formState.availabilityMode} onChange={(e) => updateField('availabilityMode', e.target.value)}>
                    <option value="immediate">Available Today (Instant)</option>
                    <option value="weekends">Weekends & Off-Hours</option>
                    <option value="short_term">Short-Term (1-4 Weeks)</option>
                    <option value="remote_only">Remote Digital Tasks</option>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">Work Preference</label>
                  <Select value={formState.workPreference} onChange={(e) => updateField('workPreference', e.target.value)}>
                    <option value="hybrid">On-Site & Remote</option>
                    <option value="onsite">On-Site Only</option>
                    <option value="remote">Remote Only</option>
                  </Select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Key Skills (comma-separated)</label>
                <Input
                  type="text"
                  placeholder="e.g. AutoCAD, BOQ, Python, Solar PV, Bricklaying"
                  value={formState.skills}
                  onChange={(e) => updateField('skills', e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Bio & Piece-Jobs You Can Deliver</label>
                <Textarea
                  rows="3"
                  placeholder="Describe your training, tools/software you use, and the quick jobs you are ready to tackle..."
                  value={formState.description}
                  onChange={(e) => updateField('description', e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">WhatsApp (e.g. 26771234567)</label>
                  <Input
                    type="text"
                    placeholder="2677xxxxxxx"
                    value={formState.whatsapp}
                    onChange={(e) => updateField('whatsapp', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">LinkedIn / Facebook / Portfolio URL</label>
                  <Input
                    type="text"
                    placeholder="https://..."
                    value={formState.facebook}
                    onChange={(e) => updateField('facebook', e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Profile Photo / Logo</label>
                <input type="file" accept="image/*" onChange={onImageUpload} className="block w-full text-sm text-slate-400" />
              </div>
            </div>

            <div className="flex flex-col space-y-4">
              <div className="flex justify-between items-center">
                <label className="block text-sm font-medium text-slate-300">Pin Your Location on Map</label>
                <button
                  type="button"
                  onClick={useMyGps}
                  className="text-xs px-3 py-1 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/30"
                >
                  📍 Use My Current GPS
                </button>
              </div>
              <div className="flex-1 min-h-[340px] w-full rounded-xl overflow-hidden border border-slate-700 relative z-0">
                <MapContainer
                  center={formState.position || DEFAULT_COORDS}
                  zoom={12}
                  style={{ height: '100%', width: '100%', zIndex: 1 }}
                >
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <LocationPicker
                    position={formState.position}
                    setPosition={(pos) => updateField('position', pos)}
                  />
                </MapContainer>
              </div>
              <p className="text-xs text-slate-400">
                Click anywhere on the map so nearby clients searching within 5-50 km can discover you immediately.
              </p>
            </div>
          </div>

          {/* Pre-scoped Micro-Service Packages */}
          <div className="pt-6 border-t border-slate-700/70 space-y-3">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-white">Pre-Scoped Piece-Job Packages (Optional)</h3>
                <p className="text-xs text-slate-400">Like Fiverr: offer clear quick tasks with upfront pricing (e.g. "2D Floor Plan + BOQ - P600").</p>
              </div>
              <Button type="button" onClick={addPackage} className="!py-1.5 !px-3 text-xs">
                + Add Package
              </Button>
            </div>
            {(formState.servicePackages || []).map((pkg, idx) => (
              <div key={idx} className="grid md:grid-cols-12 gap-3 bg-slate-900/50 border border-slate-700 rounded-xl p-3">
                <Input
                  className="md:col-span-4 !py-2 text-sm"
                  placeholder="Package Title (e.g. Solar Sizing Report)"
                  value={pkg.title}
                  onChange={(e) => updatePackage(idx, 'title', e.target.value)}
                />
                <Input
                  type="number"
                  className="md:col-span-2 !py-2 text-sm"
                  placeholder="Price (P)"
                  value={pkg.price}
                  onChange={(e) => updatePackage(idx, 'price', e.target.value)}
                />
                <Input
                  className="md:col-span-2 !py-2 text-sm"
                  placeholder="Turnaround"
                  value={pkg.turnaround}
                  onChange={(e) => updatePackage(idx, 'turnaround', e.target.value)}
                />
                <Input
                  className="md:col-span-3 !py-2 text-sm"
                  placeholder="Short deliverable summary"
                  value={pkg.description}
                  onChange={(e) => updatePackage(idx, 'description', e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => removePackage(idx)}
                  className="md:col-span-1 text-rose-400 hover:text-rose-300 text-xs font-bold"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          {/* Academic Capstone & Portfolio Projects */}
          <div className="pt-6 border-t border-slate-700/70 space-y-3">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-white">Academic Capstone & Practical Projects (Optional)</h3>
                <p className="text-xs text-slate-400">No full-time work history yet? Add your final-year project, thesis, lab simulation, or site build.</p>
              </div>
              <Button type="button" onClick={addCapstone} className="!py-1.5 !px-3 text-xs">
                + Add Project
              </Button>
            </div>
            {(formState.capstoneProjects || []).map((proj, idx) => (
              <div key={idx} className="grid md:grid-cols-12 gap-3 bg-slate-900/50 border border-slate-700 rounded-xl p-3">
                <Input
                  className="md:col-span-3 !py-2 text-sm"
                  placeholder="Project Title"
                  value={proj.title}
                  onChange={(e) => updateCapstone(idx, 'title', e.target.value)}
                />
                <Input
                  className="md:col-span-3 !py-2 text-sm"
                  placeholder="Tools (AutoCAD, MATLAB, Python)"
                  value={proj.tools}
                  onChange={(e) => updateCapstone(idx, 'tools', e.target.value)}
                />
                <Input
                  className="md:col-span-3 !py-2 text-sm"
                  placeholder="Outcome / Summary"
                  value={proj.summary}
                  onChange={(e) => updateCapstone(idx, 'summary', e.target.value)}
                />
                <Input
                  className="md:col-span-2 !py-2 text-sm"
                  placeholder="Link (optional)"
                  value={proj.link}
                  onChange={(e) => updateCapstone(idx, 'link', e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => removeCapstone(idx)}
                  className="md:col-span-1 text-rose-400 hover:text-rose-300 text-xs font-bold"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <div className="pt-4 flex gap-4">
            <Button primary type="submit" className="flex-1">
              {isEdit ? 'Save Profile Changes' : 'Publish Freelancer Profile'}
            </Button>
            <Button type="button" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </form>
      </GlassCard>
    </div>
  );
}
