import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { GlassCard, Input, Select, Textarea, Button, Badge } from './ui';
import { DEFAULT_COORDS, customMarker } from '../constants';

const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function HireLocationPicker({ position, setPosition }) {
  useMapEvents({
    click(e) {
      setPosition([e.latlng.lat, e.latlng.lng]);
    }
  });
  return position ? <Marker position={position} icon={customMarker} /> : null;
}

export default function EngageModal({
  isOpen,
  onClose,
  onSubmit,
  user,
  provider,
  prefillPackage = null,
  prefillGig = null,
  currentPosition = null
}) {
  const todayStr = new Date().toISOString().slice(0, 10);

  const [engagementType, setEngagementType] = useState('once_off');
  const [title, setTitle] = useState(
    prefillPackage?.title || prefillGig?.title || `Engage ${provider?.name || 'Talent'}`
  );
  const [scopeDescription, setScopeDescription] = useState(
    prefillPackage?.description ||
      prefillGig?.description ||
      `Direct engagement with ${provider?.name || 'talent'} for ${provider?.category || 'services'}.`
  );
  const [agreedRate, setAgreedRate] = useState(
    String(prefillPackage?.price || prefillGig?.budget || provider?.hourlyRate || '')
  );
  const [rateType, setRateType] = useState(
    prefillPackage ? 'fixed' : prefillGig?.budgetType || provider?.rateType || 'fixed'
  );
  const [durationValue, setDurationValue] = useState('4');
  const [durationUnit, setDurationUnit] = useState('hours');
  const [workMode, setWorkMode] = useState(
    prefillGig?.workMode || (provider?.workPreference === 'remote' ? 'remote' : 'onsite')
  );
  const [hireLocationName, setHireLocationName] = useState(prefillGig?.locationName || 'Gaborone');
  const [position, setPosition] = useState(
    prefillGig?.location?.coordinates?.length === 2
      ? [prefillGig.location.coordinates[1], prefillGig.location.coordinates[0]]
      : currentPosition || DEFAULT_COORDS
  );
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState('');
  const [workingDays, setWorkingDays] = useState(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('17:00');
  const [termsSummary, setTermsSummary] = useState('');
  const [initialMessage, setInitialMessage] = useState(
    `Hi ${provider?.name || ''}, I'd like to hire you on MotswanaMarket. Please review the agreement details and confirm so we can start.`
  );
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !provider) return null;

  const toggleDay = (day) => {
    setWorkingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const useMyGps = () => {
    if (!navigator.geolocation) return alert('Geolocation is not supported by your browser.');
    navigator.geolocation.getCurrentPosition(
      (pos) => setPosition([pos.coords.latitude, pos.coords.longitude]),
      () => alert('Could not get your current GPS location. Click on the map instead.')
    );
  };

  const handleEngagementTypeChange = (nextType) => {
    setEngagementType(nextType);
    if (nextType === 'once_off') {
      setDurationUnit('hours');
      setDurationValue('4');
    } else {
      setDurationUnit('days');
      setDurationValue('5');
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!user) return alert('Please log in to engage talent.');
    setSubmitting(true);
    try {
      await onSubmit({
        hirerUserId: user.id,
        hirerEmail: user.email,
        hirerName: user.email?.split('@')[0] || 'Client',
        workerProviderId: provider._id,
        workerUserId: provider.userId,
        gigId: prefillGig?._id,
        title,
        scopeDescription,
        engagementType,
        durationUnit,
        durationValue: Number(durationValue) || 1,
        agreedRate: Number(agreedRate) || 0,
        rateType,
        workMode,
        workingSchedule: {
          startDate,
          endDate,
          workingDays,
          startTime,
          endTime,
          timezoneOffsetMinutes: -new Date().getTimezoneOffset()
        },
        hireLocationName,
        hireLng: position[1],
        hireLat: position[0],
        termsSummary,
        initialMessage
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm overflow-y-auto p-4 flex items-start justify-center">
      <div className="w-full max-w-4xl my-6">
        <GlassCard className="border-cyan-500/40 space-y-5">
          <div className="flex justify-between items-start gap-4 border-b border-slate-700/70 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <Badge color="cyan">In-App Engage Model</Badge>
                <Badge color="emerald">Mutual Agreement Required</Badge>
              </div>
              <h2 className="text-2xl font-black text-white">
                Engage & Hire {provider.name}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Starts an in-app chat & formal agreement. Sends an in-app notification and queues SMS/Email notification (external SMS/Email disabled for now).
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-bold"
            >
              ✕ Close
            </button>
          </div>

          <form onSubmit={handleFormSubmit} className="space-y-5">
            {/* Engagement Mode Selection */}
            <div className="grid md:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleEngagementTypeChange('once_off')}
                className={`p-4 rounded-xl border text-left transition-all ${
                  engagementType === 'once_off'
                    ? 'bg-cyan-500/20 border-cyan-400 text-white'
                    : 'bg-slate-900/60 border-slate-700 text-slate-300 hover:border-slate-500'
                }`}
              >
                <div className="font-bold text-sm flex items-center justify-between">
                  <span>⚡ Once-Off Job (Hours / 1 Day)</span>
                  {engagementType === 'once_off' && <Badge color="cyan">Selected</Badge>}
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Tracks worker on the map from their current location until they reach your hire location.
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleEngagementTypeChange('ongoing')}
                className={`p-4 rounded-xl border text-left transition-all ${
                  engagementType === 'ongoing'
                    ? 'bg-emerald-500/20 border-emerald-400 text-white'
                    : 'bg-slate-900/60 border-slate-700 text-slate-300 hover:border-slate-500'
                }`}
              >
                <div className="font-bold text-sm flex items-center justify-between">
                  <span>📅 Ongoing / Scheduled Job</span>
                  {engagementType === 'ongoing' && <Badge color="emerald">Selected</Badge>}
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Tracks worker on the map only during agreed working times, with everyday progress feedback.
                </p>
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Engagement / Job Title *</label>
                  <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">Job Scope & Deliverables *</label>
                  <Textarea
                    rows="3"
                    required
                    value={scopeDescription}
                    onChange={(e) => setScopeDescription(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Agreed Rate (BWP)</label>
                    <Input
                      type="number"
                      min="0"
                      placeholder="e.g. 650"
                      value={agreedRate}
                      onChange={(e) => setAgreedRate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Rate Unit</label>
                    <Select value={rateType} onChange={(e) => setRateType(e.target.value)}>
                      <option value="fixed">Fixed Total</option>
                      <option value="hourly">Per Hour</option>
                      <option value="daily">Per Day</option>
                      <option value="negotiable">Negotiable</option>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Duration</label>
                    <Input
                      type="number"
                      min="1"
                      value={durationValue}
                      onChange={(e) => setDurationValue(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Unit</label>
                    <Select value={durationUnit} onChange={(e) => setDurationUnit(e.target.value)}>
                      <option value="hours">Hours</option>
                      <option value="day">Day (Once-off)</option>
                      <option value="days">Days</option>
                      <option value="weeks">Weeks</option>
                      <option value="months">Months</option>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Work Mode</label>
                    <Select value={workMode} onChange={(e) => setWorkMode(e.target.value)}>
                      <option value="onsite">On-Site</option>
                      <option value="hybrid">Hybrid</option>
                      <option value="remote">Remote</option>
                    </Select>
                  </div>
                </div>

                {engagementType === 'ongoing' && (
                  <div className="bg-slate-900/70 border border-emerald-500/30 rounded-xl p-3.5 space-y-3">
                    <div className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                      Agreed Working Times (Map Tracking Window)
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Start Date</label>
                        <Input
                          type="date"
                          className="!py-1.5 text-xs"
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">End Date (optional)</label>
                        <Input
                          type="date"
                          className="!py-1.5 text-xs"
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Work Starts At</label>
                        <Input
                          type="time"
                          className="!py-1.5 text-xs"
                          value={startTime}
                          onChange={(e) => setStartTime(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Work Ends At</label>
                        <Input
                          type="time"
                          className="!py-1.5 text-xs"
                          value={endTime}
                          onChange={(e) => setEndTime(e.target.value)}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Working Days</label>
                      <div className="flex flex-wrap gap-1.5">
                        {ALL_DAYS.map((day) => {
                          const active = workingDays.includes(day);
                          return (
                            <button
                              key={day}
                              type="button"
                              onClick={() => toggleDay(day)}
                              className={`px-2.5 py-1 rounded text-xs font-bold border ${
                                active
                                  ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/60'
                                  : 'bg-slate-800 text-slate-400 border-slate-700'
                              }`}
                            >
                              {day}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs text-slate-300 mb-1">Additional Agreement Terms (Optional)</label>
                  <Input
                    placeholder="e.g. Tools provided on site, daily check-in at 08:00"
                    value={termsSummary}
                    onChange={(e) => setTermsSummary(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-3.5 flex flex-col">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Hire Location Name</label>
                  <Input
                    value={hireLocationName}
                    onChange={(e) => setHireLocationName(e.target.value)}
                    placeholder="e.g. Gaborone - Phase 2"
                  />
                </div>

                {workMode !== 'remote' && (
                  <div className="flex-1 flex flex-col">
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs text-slate-300">Pin Hire Location on Map</label>
                      <button
                        type="button"
                        onClick={useMyGps}
                        className="text-xs px-2.5 py-1 rounded bg-blue-600/25 text-blue-200 border border-blue-500/40"
                      >
                        📍 Use My GPS
                      </button>
                    </div>
                    <div className="flex-1 min-h-[220px] rounded-xl overflow-hidden border border-slate-700 relative z-0">
                      <MapContainer center={position} zoom={12} style={{ height: '100%', width: '100%', zIndex: 1 }}>
                        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                        <HireLocationPicker position={position} setPosition={setPosition} />
                      </MapContainer>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs text-slate-300 mb-1">In-App Message to {provider.name} *</label>
                  <Textarea
                    rows="3"
                    required
                    value={initialMessage}
                    onChange={(e) => setInitialMessage(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-3 pt-3 border-t border-slate-700/70">
              <Button type="button" onClick={onClose}>
                Cancel
              </Button>
              <Button primary type="submit" disabled={submitting}>
                {submitting ? 'Sending Offer...' : 'Send Engagement Offer & Open Chat'}
              </Button>
            </div>
          </form>
        </GlassCard>
      </div>
    </div>
  );
}
