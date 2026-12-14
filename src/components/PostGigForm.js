import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { GlassCard, Input, Select, Textarea, Button } from './ui';
import { CATEGORIES, JOB_TEMPLATES, DEFAULT_COORDS, customMarker } from '../constants';

function GigLocationPicker({ position, setPosition }) {
  useMapEvents({
    click(e) {
      setPosition([e.latlng.lat, e.latlng.lng]);
    }
  });
  return position ? <Marker position={position} icon={customMarker} /> : null;
}

export default function PostGigForm({ user, currentPosition, onSubmit, onCancel }) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const defaultDeadlineStr = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [gigType, setGigType] = useState('piece_job');
  const [targetTalent, setTargetTalent] = useState('any');
  const [budget, setBudget] = useState('');
  const [budgetType, setBudgetType] = useState('fixed');
  const [duration, setDuration] = useState('1-3 Days');
  const [expiresAt, setExpiresAt] = useState(defaultDeadlineStr);
  const [workMode, setWorkMode] = useState('onsite');
  const [locationName, setLocationName] = useState('Gaborone');
  const [skillsRequired, setSkillsRequired] = useState('');
  const [description, setDescription] = useState('');
  const [posterName, setPosterName] = useState(user?.email?.split('@')[0] || '');
  const [isTryBeforeHire, setIsTryBeforeHire] = useState(false);
  const [position, setPosition] = useState(currentPosition || DEFAULT_COORDS);

  const useMyGps = () => {
    if (!navigator.geolocation) return alert('Geolocation is not supported by your browser.');
    navigator.geolocation.getCurrentPosition(
      (pos) => setPosition([pos.coords.latitude, pos.coords.longitude]),
      () => alert('Could not get your current GPS location. Please click on the map.')
    );
  };

  const applyTemplate = (tpl) => {
    setTitle(tpl.title);
    setCategory(tpl.category);
    setGigType(tpl.gigType);
    setTargetTalent(tpl.targetTalent);
    setBudget(String(tpl.budget));
    setBudgetType(tpl.budgetType);
    setDuration(tpl.duration);
    setWorkMode(tpl.workMode);
    setSkillsRequired(tpl.skillsRequired);
    setIsTryBeforeHire(tpl.isTryBeforeHire);
    setDescription(tpl.description);
    if (tpl.workMode === 'remote') {
      setLocationName('Remote / Anywhere');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!user) return alert('Please log in to post a piece job.');
    onSubmit({
      posterId: user.id,
      posterEmail: user.email,
      posterName,
      title,
      category,
      gigType,
      targetTalent,
      budget: Number(budget) || 0,
      budgetType,
      duration,
      expiresAt,
      workMode,
      locationName,
      skillsRequired,
      description,
      isTryBeforeHire,
      lng: position[1],
      lat: position[0]
    });
  };

  return (
    <div className="max-w-5xl mx-auto py-6">
      <GlassCard>
        <div className="mb-6">
          <h2 className="text-3xl font-black text-white">Post a Piece Job or Micro-Internship</h2>
          <p className="text-slate-400 text-sm mt-1">
            Tap a quick template below or describe your short-term job. Unemployed graduates, engineers, and builders will send quotes directly with 0% commission.
          </p>
        </div>

        {/* 1-Click Task Slicing Templates */}
        <div className="mb-6">
          <div className="text-xs uppercase tracking-wider text-cyan-400 font-bold mb-2">
            ⚡ Quick Start Templates (Click to Pre-Fill)
          </div>
          <div className="flex flex-wrap gap-2">
            {JOB_TEMPLATES.map((tpl, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => applyTemplate(tpl)}
                className="px-3 py-1.5 rounded-lg bg-slate-900/80 hover:bg-cyan-500/20 border border-slate-700 hover:border-cyan-500/50 text-xs text-slate-200 transition-all"
              >
                + {tpl.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-slate-300 mb-1">Job Title *</label>
              <Input
                required
                placeholder="e.g. Need Civil Grad for House Plan BOQ & Structural Check"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-slate-300 mb-1">Discipline / Category *</label>
                <Select required value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="" disabled>Select category...</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-1">Job Type</label>
                <Select value={gigType} onChange={(e) => setGigType(e.target.value)}>
                  <option value="piece_job">Quick Piece Job</option>
                  <option value="weekend_gig">Weekend / Time-Off Gig</option>
                  <option value="short_term">Short-Term Contract</option>
                  <option value="micro_internship">Micro-Internship (Graduate)</option>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-sm text-slate-300 mb-1">Budget (BWP)</label>
                <Input
                  type="number"
                  min="0"
                  placeholder="e.g. 850"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-1">Pay Type</label>
                <Select value={budgetType} onChange={(e) => setBudgetType(e.target.value)}>
                  <option value="fixed">Fixed Total</option>
                  <option value="hourly">Per Hour</option>
                  <option value="daily">Per Day</option>
                  <option value="negotiable">Negotiable</option>
                </Select>
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-1">Duration</label>
                <Input
                  placeholder="e.g. 1-3 Days"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-sm text-slate-300 mb-1">Work Mode</label>
                <Select value={workMode} onChange={(e) => setWorkMode(e.target.value)}>
                  <option value="onsite">On-Site</option>
                  <option value="remote">Remote</option>
                  <option value="hybrid">Hybrid</option>
                </Select>
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-1">Preferred Talent</label>
                <Select value={targetTalent} onChange={(e) => setTargetTalent(e.target.value)}>
                  <option value="any">Any Qualified Talent</option>
                  <option value="graduate">University Graduate</option>
                  <option value="postgraduate">Post-Graduate (MSc/MEng)</option>
                  <option value="engineer">Engineer</option>
                  <option value="builder">Builder / Tradesperson</option>
                </Select>
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-1">Deadline / Expiry Date *</label>
                <Input
                  type="date"
                  required
                  min={todayStr}
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-slate-300 mb-1">Skills Needed (comma-separated)</label>
              <Input
                placeholder="e.g. AutoCAD, Solar PV, Bricklaying, Python"
                value={skillsRequired}
                onChange={(e) => setSkillsRequired(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm text-slate-300 mb-1">Clear Scope & Deliverables *</label>
              <Textarea
                rows="4"
                required
                placeholder="Describe exactly what needs to be done, tools/materials available, and expected output..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm text-purple-300 cursor-pointer bg-purple-500/10 border border-purple-500/30 rounded-lg p-3">
              <input
                type="checkbox"
                checked={isTryBeforeHire}
                onChange={(e) => setIsTryBeforeHire(e.target.checked)}
                className="w-4 h-4"
              />
              <span>
                <strong>Try-Before-You-Hire Opportunity:</strong> Strong performance on this piece job may lead to a longer contract or full-time role.
              </span>
            </label>
          </div>

          <div className="space-y-4 flex flex-col">
            <div>
              <label className="block text-sm text-slate-300 mb-1">Your Name / Company *</label>
              <Input required value={posterName} onChange={(e) => setPosterName(e.target.value)} />
            </div>

            <div>
              <label className="block text-sm text-slate-300 mb-1">Area / Location Name</label>
              <Input
                placeholder="e.g. Gaborone - Block 8, Francistown, or Remote"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
              />
            </div>

            <div className="flex-1 flex flex-col">
              <div className="flex justify-between items-center mb-1">
                <label className="block text-sm text-slate-300">Pin Job Site on Map (optional for remote)</label>
                <button
                  type="button"
                  onClick={useMyGps}
                  className="text-xs px-2.5 py-1 rounded bg-blue-600/25 text-blue-200 border border-blue-500/40 hover:bg-blue-600/40"
                >
                  📍 Use My Current GPS
                </button>
              </div>
              <div className="flex-1 min-h-[280px] rounded-xl overflow-hidden border border-slate-700 relative z-0">
                <MapContainer center={position} zoom={12} style={{ height: '100%', width: '100%', zIndex: 1 }}>
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <GigLocationPicker position={position} setPosition={setPosition} />
                </MapContainer>
              </div>
            </div>

            <div className="pt-2 flex gap-3">
              <Button primary type="submit" className="flex-1">
                Publish Piece Job
              </Button>
              <Button type="button" onClick={onCancel}>
                Cancel
              </Button>
            </div>
          </div>
        </form>
      </GlassCard>
    </div>
  );
}
