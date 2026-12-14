import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { GlassCard, Badge, Button, Input, Select, Textarea, formatRate } from './ui';
import {
  DEFAULT_COORDS,
  providerCurrentMarker,
  graduateLiveMarker,
  customMarker,
  formatTimeAgo
} from '../constants';

const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const STATUS_COLORS = {
  negotiating: 'amber',
  agreed: 'cyan',
  en_route: 'purple',
  in_progress: 'emerald',
  completed: 'blue',
  cancelled: 'rose'
};

const FEEDBACK_TAG_LABELS = {
  on_track: 'On Track',
  great_progress: 'Great Progress',
  needs_attention: 'Needs Attention',
  completed_day: 'Day Completed'
};

function FitEngagementBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    const valid = (points || []).filter((p) => Array.isArray(p) && p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]));
    if (valid.length >= 2) {
      map.fitBounds(L.latLngBounds(valid), { padding: [50, 50], maxZoom: 15 });
    } else if (valid.length === 1) {
      map.setView(valid[0], 13);
    }
  }, [map, points]);
  return null;
}

export default function EngagementWorkspace({
  user,
  engagements = [],
  selectedEngagementId,
  setSelectedEngagementId,
  onRefreshEngagements,
  onSendMessage,
  onAgreeTerms,
  onUpdateTerms,
  onStartJob,
  onUpdateWorkerLocation,
  onMarkArrived,
  onSubmitFeedback,
  onUpdateStatus,
  currentPosition
}) {
  const [roleFilter, setRoleFilter] = useState('all'); // 'all' | 'hirer' | 'worker'
  const [chatText, setChatText] = useState('');
  const [editingTerms, setEditingTerms] = useState(false);

  const selected =
    engagements.find((e) => e._id === selectedEngagementId) || engagements[0] || null;

  // Edit terms draft state
  const [termsDraft, setTermsDraft] = useState(null);

  // Everyday feedback form state
  const todayStr = new Date().toISOString().slice(0, 10);
  const [feedbackDate, setFeedbackDate] = useState(todayStr);
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackTag, setFeedbackTag] = useState('on_track');
  const [feedbackComment, setFeedbackComment] = useState('');

  const buildTermsDraft = (eng) => ({
    title: eng.title || '',
    scopeDescription: eng.scopeDescription || '',
    engagementType: eng.engagementType || 'once_off',
    durationValue: String(eng.durationValue || 1),
    durationUnit: eng.durationUnit || 'hours',
    agreedRate: String(eng.agreedRate || 0),
    rateType: eng.rateType || 'fixed',
    workMode: eng.workMode || 'onsite',
    hireLocationName: eng.hireLocationName || 'Gaborone',
    termsSummary: eng.agreement?.termsSummary || '',
    workingSchedule: {
      startDate: eng.workingSchedule?.startDate || todayStr,
      endDate: eng.workingSchedule?.endDate || '',
      workingDays: eng.workingSchedule?.workingDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      startTime: eng.workingSchedule?.startTime || '08:00',
      endTime: eng.workingSchedule?.endTime || '17:00',
      timezoneOffsetMinutes:
        eng.workingSchedule?.timezoneOffsetMinutes ?? -new Date().getTimezoneOffset()
    }
  });

  useEffect(() => {
    setEditingTerms(false);
    setTermsDraft(null);
  }, [selected?._id]);

  const filtered = engagements.filter((e) => {
    if (roleFilter === 'hirer') return String(e.hirerUserId) === String(user?.id);
    if (roleFilter === 'worker') return String(e.workerUserId) === String(user?.id);
    return true;
  });

  if (engagements.length === 0) {
    return (
      <div className="max-w-5xl mx-auto">
        <GlassCard className="text-center py-14 space-y-3">
          <div className="text-4xl">🤝</div>
          <h3 className="text-2xl font-bold text-white">No Active Engagements Yet</h3>
          <p className="text-slate-400 text-sm max-w-lg mx-auto">
            Browse available graduates, engineers, and builders and click <strong>Engage / Hire In-App</strong> to start an in-app chat, make a mutual agreement, and track jobs on the map.
          </p>
        </GlassCard>
      </div>
    );
  }

  const isHirer = selected && String(selected.hirerUserId) === String(user?.id);
  const isWorker = selected && String(selected.workerUserId) === String(user?.id);
  const myAgreed = isHirer
    ? selected?.agreement?.hirerAgreed
    : isWorker
      ? selected?.agreement?.workerAgreed
      : false;
  const bothAgreed = Boolean(
    selected?.agreement?.hirerAgreed && selected?.agreement?.workerAgreed
  );

  const trackingState = selected?.trackingState || {};
  const hireCoords =
    selected?.hireLocation?.coordinates?.length === 2
      ? [selected.hireLocation.coordinates[1], selected.hireLocation.coordinates[0]]
      : DEFAULT_COORDS;
  const workerOriginCoords =
    selected?.workerOriginLocation?.coordinates?.length === 2
      ? [selected.workerOriginLocation.coordinates[1], selected.workerOriginLocation.coordinates[0]]
      : null;
  const workerCurrentCoords =
    selected?.workerCurrentLocation?.coordinates?.length === 2
      ? [selected.workerCurrentLocation.coordinates[1], selected.workerCurrentLocation.coordinates[0]]
      : null;
  const routeTrailPoints = (selected?.routeTrail || []).map((pt) => [pt.lat, pt.lng]);

  const handleChatSubmit = async (e) => {
    e.preventDefault();
    if (!chatText.trim() || !selected) return;
    await onSendMessage(selected._id, chatText);
    setChatText('');
  };

  const handleSaveTerms = async (e) => {
    e.preventDefault();
    if (!selected || !termsDraft) return;
    await onUpdateTerms(selected._id, {
      ...termsDraft,
      durationValue: Number(termsDraft.durationValue) || 1,
      agreedRate: Number(termsDraft.agreedRate) || 0
    });
    setEditingTerms(false);
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!selected || !feedbackComment.trim()) return;
    await onSubmitFeedback(selected._id, {
      date: feedbackDate,
      rating: Number(feedbackRating),
      statusTag: feedbackTag,
      comment: feedbackComment
    });
    setFeedbackComment('');
  };

  const toggleDraftDay = (day) => {
    setTermsDraft((prev) => {
      const days = prev.workingSchedule.workingDays || [];
      const nextDays = days.includes(day) ? days.filter((d) => d !== day) : [...days, day];
      return {
        ...prev,
        workingSchedule: { ...prev.workingSchedule, workingDays: nextDays }
      };
    });
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="text-3xl font-black text-white">Engagements & Live Job Tracking</h2>
          <p className="text-slate-400 text-sm">
            In-built communication, mutual agreements, working-hours/transit GPS map tracking, and everyday feedback.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {['all', 'hirer', 'worker'].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setRoleFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                roleFilter === f
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                  : 'bg-slate-900/60 text-slate-400 border-slate-700'
              }`}
            >
              {f === 'all' ? 'All' : f === 'hirer' ? 'As Hirer' : 'As Talent'}
            </button>
          ))}
          {onRefreshEngagements && (
            <button
              type="button"
              onClick={onRefreshEngagements}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-xs font-bold"
            >
              🔄 Refresh
            </button>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Engagement List */}
        <div className="lg:col-span-4 space-y-3 max-h-[780px] overflow-y-auto pr-1">
          {filtered.map((eng) => {
            const active = selected?._id === eng._id;
            const userIsHirer = String(eng.hirerUserId) === String(user?.id);
            return (
              <div
                key={eng._id}
                onClick={() => setSelectedEngagementId(eng._id)}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  active
                    ? 'bg-cyan-500/15 border-cyan-400/60 shadow-lg'
                    : 'bg-slate-900/65 border-slate-700/70 hover:border-slate-500'
                }`}
              >
                <div className="flex justify-between items-start gap-2 mb-1.5">
                  <Badge color={eng.engagementType === 'once_off' ? 'purple' : 'cyan'}>
                    {eng.engagementType === 'once_off' ? 'Once-Off' : 'Ongoing'}
                  </Badge>
                  <Badge color={STATUS_COLORS[eng.status] || 'slate'}>
                    {eng.status.replace('_', ' ').toUpperCase()}
                  </Badge>
                </div>
                <h3 className="font-bold text-white text-sm line-clamp-1">{eng.title}</h3>
                <p className="text-xs text-slate-400 mt-1">
                  {userIsHirer ? `Talent: ${eng.workerName}` : `Hirer: ${eng.hirerName}`}
                </p>
                <div className="flex justify-between items-center mt-2 text-xs">
                  <span className="text-emerald-300 font-bold">
                    {formatRate(eng.agreedRate, eng.rateType)}
                  </span>
                  <span className="text-slate-400">
                    {eng.agreement?.hirerAgreed && eng.agreement?.workerAgreed
                      ? '✓ Both Agreed'
                      : 'Pending Agreement'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Engagement Workspace */}
        {selected && (
          <div className="lg:col-span-8 space-y-6">
            {/* Header & Lifecycle Controls */}
            <GlassCard className="space-y-4">
              <div className="flex flex-wrap justify-between items-start gap-3">
                <div>
                  <div className="flex flex-wrap gap-2 mb-1.5">
                    <Badge color={isHirer ? 'blue' : 'emerald'}>
                      {isHirer ? 'You are the Hirer' : 'You are the Engaged Talent'}
                    </Badge>
                    <Badge color={selected.engagementType === 'once_off' ? 'purple' : 'cyan'}>
                      {selected.engagementType === 'once_off'
                        ? `Once-Off (${selected.durationValue} ${selected.durationUnit})`
                        : `Ongoing (${selected.durationValue} ${selected.durationUnit})`}
                    </Badge>
                    <Badge color={STATUS_COLORS[selected.status] || 'slate'}>
                      {selected.status.replace('_', ' ').toUpperCase()}
                    </Badge>
                  </div>
                  <h2 className="text-2xl font-black text-white">{selected.title}</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Hirer: <strong className="text-slate-200">{selected.hirerName}</strong> · Talent:{' '}
                    <strong className="text-slate-200">{selected.workerName}</strong> · Site:{' '}
                    <strong className="text-slate-200">{selected.hireLocationName}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {selected.status === 'agreed' && bothAgreed && (
                    <Button
                      variant="emerald"
                      onClick={() => onStartJob(selected._id)}
                      className="!py-2 !px-4 text-xs"
                    >
                      {selected.engagementType === 'once_off' && selected.workMode !== 'remote'
                        ? '🚀 Start Job & En-Route Tracking'
                        : '🚀 Start Job'}
                    </Button>
                  )}
                  {selected.status === 'en_route' && selected.engagementType === 'once_off' && (
                    <Button
                      primary
                      onClick={() => onMarkArrived(selected._id)}
                      className="!py-2 !px-4 text-xs"
                    >
                      ✓ Arrived at Hire Location
                    </Button>
                  )}
                  {['en_route', 'in_progress'].includes(selected.status) && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(selected._id, 'completed')}
                      className="px-3 py-2 rounded-lg bg-blue-600/25 hover:bg-blue-600/40 text-blue-200 border border-blue-500/40 text-xs font-bold"
                    >
                      ✓ Complete Job
                    </button>
                  )}
                  {!['completed', 'cancelled'].includes(selected.status) && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(selected._id, 'cancelled')}
                      className="px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-bold"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>

              {/* Mutual Agreement Card */}
              <div className="bg-slate-900/70 border border-slate-700 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div className="text-xs uppercase tracking-wider font-bold text-cyan-300">
                    Mutual Agreement (Required by Both Parties)
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <Badge color={selected.agreement?.hirerAgreed ? 'emerald' : 'amber'}>
                      {selected.agreement?.hirerAgreed ? '✓ Hirer Agreed' : '⏳ Hirer Pending'}
                    </Badge>
                    <Badge color={selected.agreement?.workerAgreed ? 'emerald' : 'amber'}>
                      {selected.agreement?.workerAgreed ? '✓ Talent Agreed' : '⏳ Talent Pending'}
                    </Badge>
                  </div>
                </div>

                {!editingTerms ? (
                  <>
                    <p className="text-sm text-slate-200 whitespace-pre-line">{selected.scopeDescription}</p>
                    <div className="grid sm:grid-cols-3 gap-2 text-xs bg-slate-950/50 rounded-lg p-3 border border-slate-800">
                      <div>
                        <span className="text-slate-400">Rate: </span>
                        <strong className="text-emerald-300">{formatRate(selected.agreedRate, selected.rateType)}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">Duration: </span>
                        <strong className="text-white">{selected.durationValue} {selected.durationUnit}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">Mode: </span>
                        <strong className="text-white capitalize">{selected.workMode}</strong>
                      </div>
                    </div>
                    {selected.engagementType === 'ongoing' && selected.workingSchedule && (
                      <div className="text-xs bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-3 text-emerald-200">
                        <strong>Agreed Working Times:</strong>{' '}
                        {(selected.workingSchedule.workingDays || []).join(', ')} ·{' '}
                        {selected.workingSchedule.startTime} – {selected.workingSchedule.endTime}
                        {selected.workingSchedule.startDate && ` (From ${selected.workingSchedule.startDate}`}
                        {selected.workingSchedule.endDate ? ` to ${selected.workingSchedule.endDate})` : selected.workingSchedule.startDate ? ')' : ''}
                      </div>
                    )}
                    {selected.agreement?.termsSummary && (
                      <div className="text-xs text-slate-300">
                        <span className="text-slate-400 font-semibold">Terms Note: </span>
                        {selected.agreement.termsSummary}
                      </div>
                    )}

                    {!['completed', 'cancelled'].includes(selected.status) && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {!myAgreed && (
                          <Button
                            variant="emerald"
                            onClick={() => onAgreeTerms(selected._id)}
                            className="!py-1.5 !px-4 text-xs"
                          >
                            ✓ I Agree to These Terms
                          </Button>
                        )}
                        {['negotiating', 'agreed'].includes(selected.status) && (
                          <button
                            type="button"
                            onClick={() => {
                              setTermsDraft(buildTermsDraft(selected));
                              setEditingTerms(true);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-xs font-bold"
                          >
                            ✎ Edit / Counter-Propose Terms
                          </button>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  termsDraft && (
                    <form onSubmit={handleSaveTerms} className="space-y-3 pt-1">
                      <div className="grid sm:grid-cols-2 gap-3">
                        <Input
                          className="!py-2 text-xs"
                          value={termsDraft.title}
                          onChange={(e) => setTermsDraft({ ...termsDraft, title: e.target.value })}
                          placeholder="Title"
                        />
                        <Select
                          className="!py-2 text-xs"
                          value={termsDraft.engagementType}
                          onChange={(e) => setTermsDraft({ ...termsDraft, engagementType: e.target.value })}
                        >
                          <option value="once_off">Once-Off Job (Hours / 1 Day)</option>
                          <option value="ongoing">Ongoing / Scheduled Job</option>
                        </Select>
                      </div>
                      <Textarea
                        rows="2"
                        className="!py-2 text-xs"
                        value={termsDraft.scopeDescription}
                        onChange={(e) => setTermsDraft({ ...termsDraft, scopeDescription: e.target.value })}
                      />
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <Input
                          type="number"
                          className="!py-1.5 text-xs"
                          value={termsDraft.agreedRate}
                          onChange={(e) => setTermsDraft({ ...termsDraft, agreedRate: e.target.value })}
                          placeholder="Rate (BWP)"
                        />
                        <Select
                          className="!py-1.5 text-xs"
                          value={termsDraft.rateType}
                          onChange={(e) => setTermsDraft({ ...termsDraft, rateType: e.target.value })}
                        >
                          <option value="fixed">Fixed</option>
                          <option value="hourly">Hourly</option>
                          <option value="daily">Daily</option>
                          <option value="negotiable">Negotiable</option>
                        </Select>
                        <Input
                          type="number"
                          className="!py-1.5 text-xs"
                          value={termsDraft.durationValue}
                          onChange={(e) => setTermsDraft({ ...termsDraft, durationValue: e.target.value })}
                        />
                        <Select
                          className="!py-1.5 text-xs"
                          value={termsDraft.durationUnit}
                          onChange={(e) => setTermsDraft({ ...termsDraft, durationUnit: e.target.value })}
                        >
                          <option value="hours">Hours</option>
                          <option value="day">Day</option>
                          <option value="days">Days</option>
                          <option value="weeks">Weeks</option>
                          <option value="months">Months</option>
                        </Select>
                      </div>

                      {termsDraft.engagementType === 'ongoing' && (
                        <div className="bg-slate-950/50 border border-slate-800 rounded-lg p-3 space-y-2">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            <Input
                              type="date"
                              className="!py-1.5 text-xs"
                              value={termsDraft.workingSchedule.startDate}
                              onChange={(e) =>
                                setTermsDraft({
                                  ...termsDraft,
                                  workingSchedule: { ...termsDraft.workingSchedule, startDate: e.target.value }
                                })
                              }
                            />
                            <Input
                              type="date"
                              className="!py-1.5 text-xs"
                              value={termsDraft.workingSchedule.endDate}
                              onChange={(e) =>
                                setTermsDraft({
                                  ...termsDraft,
                                  workingSchedule: { ...termsDraft.workingSchedule, endDate: e.target.value }
                                })
                              }
                            />
                            <Input
                              type="time"
                              className="!py-1.5 text-xs"
                              value={termsDraft.workingSchedule.startTime}
                              onChange={(e) =>
                                setTermsDraft({
                                  ...termsDraft,
                                  workingSchedule: { ...termsDraft.workingSchedule, startTime: e.target.value }
                                })
                              }
                            />
                            <Input
                              type="time"
                              className="!py-1.5 text-xs"
                              value={termsDraft.workingSchedule.endTime}
                              onChange={(e) =>
                                setTermsDraft({
                                  ...termsDraft,
                                  workingSchedule: { ...termsDraft.workingSchedule, endTime: e.target.value }
                                })
                              }
                            />
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {ALL_DAYS.map((day) => {
                              const active = termsDraft.workingSchedule.workingDays.includes(day);
                              return (
                                <button
                                  key={day}
                                  type="button"
                                  onClick={() => toggleDraftDay(day)}
                                  className={`px-2 py-0.5 rounded text-xs font-bold border ${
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
                      )}

                      <Input
                        className="!py-1.5 text-xs"
                        placeholder="Terms note..."
                        value={termsDraft.termsSummary}
                        onChange={(e) => setTermsDraft({ ...termsDraft, termsSummary: e.target.value })}
                      />
                      <div className="flex gap-2">
                        <Button primary type="submit" className="!py-1.5 !px-3 text-xs">
                          Save & Propose Updated Terms
                        </Button>
                        <Button type="button" onClick={() => setEditingTerms(false)} className="!py-1.5 !px-3 text-xs">
                          Cancel
                        </Button>
                      </div>
                    </form>
                  )
                )}
              </div>
            </GlassCard>

            {/* Map Tracking Panel */}
            <GlassCard className="space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-3">
                <div>
                  <h3 className="text-xl font-bold text-white">
                    {selected.engagementType === 'once_off'
                      ? 'Live Worker Transit Map (Current Location → Hire Location)'
                      : 'Working-Hours Worker Location Map'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">{trackingState.trackingReason}</p>
                </div>

                {isWorker && ['en_route', 'in_progress'].includes(selected.status) && selected.workMode !== 'remote' && (
                  <button
                    type="button"
                    onClick={() => onUpdateWorkerLocation(selected._id)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-200 border border-emerald-500/40 text-xs font-bold"
                  >
                    📍 Broadcast My Live GPS
                  </button>
                )}
              </div>

              {selected.workMode === 'remote' ? (
                <div className="bg-slate-900/60 border border-slate-700 rounded-xl p-6 text-center text-sm text-slate-300">
                  🌐 Remote engagement — no physical travel GPS tracking needed.
                </div>
              ) : selected.engagementType === 'ongoing' && selected.status === 'in_progress' && !trackingState.trackingAllowed ? (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-6 text-center space-y-2">
                  <div className="text-2xl">⏸️</div>
                  <div className="font-bold text-amber-200">
                    Map Tracking Paused Outside Agreed Working Hours
                  </div>
                  <p className="text-xs text-slate-300 max-w-md mx-auto">
                    {trackingState.trackingReason}. Live worker tracking automatically resumes during the agreed working schedule ({(selected.workingSchedule?.workingDays || []).join(', ')}{' '}
                    {selected.workingSchedule?.startTime}–{selected.workingSchedule?.endTime}).
                  </p>
                </div>
              ) : selected.engagementType === 'once_off' && selected.arrivedAtHireLocation ? (
                <div className="space-y-3">
                  <div className="bg-emerald-500/15 border border-emerald-500/40 rounded-xl p-4 flex flex-wrap justify-between items-center gap-2">
                    <div>
                      <div className="font-bold text-emerald-200 text-sm">
                        ✓ Worker Reached Hire Location ({selected.hireLocationName})
                      </div>
                      <div className="text-xs text-slate-300">
                        Transit tracking ended upon arrival{selected.arrivedAt ? ` (${formatTimeAgo(selected.arrivedAt)})` : ''}.
                      </div>
                    </div>
                    <Badge color="emerald">Arrived</Badge>
                  </div>
                  <div className="h-[240px] rounded-xl overflow-hidden border border-slate-700">
                    <MapContainer center={hireCoords} zoom={14} style={{ height: '100%', width: '100%' }}>
                      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                      <Marker position={hireCoords} icon={providerCurrentMarker}>
                        <Popup>
                          <div className="text-slate-900 font-bold text-xs">📍 Hire Location ({selected.hireLocationName})</div>
                        </Popup>
                      </Marker>
                    </MapContainer>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {trackingState.trackingAllowed && trackingState.distanceRemainingKm !== null && (
                    <div className="flex flex-wrap items-center gap-3 text-xs bg-slate-900/70 border border-cyan-500/30 rounded-lg px-3 py-2">
                      <span className="text-cyan-300 font-bold">
                        🚗 {trackingState.distanceRemainingKm.toFixed(2)} km to {selected.hireLocationName} (~{trackingState.etaMinutes} min)
                      </span>
                      {selected.workerLocationUpdatedAt && (
                        <span className="text-slate-400">
                          Updated: {formatTimeAgo(selected.workerLocationUpdatedAt)}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="h-[340px] rounded-xl overflow-hidden border border-slate-700 relative z-0">
                    <MapContainer
                      center={workerCurrentCoords || currentPosition || hireCoords}
                      zoom={13}
                      style={{ height: '100%', width: '100%' }}
                    >
                      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                      <FitEngagementBounds
                        points={[hireCoords, workerOriginCoords, workerCurrentCoords].filter(Boolean)}
                      />

                      <Marker position={hireCoords} icon={providerCurrentMarker}>
                        <Popup>
                          <div className="text-slate-900 font-bold text-xs">
                            📍 Hire Location: {selected.hireLocationName}
                          </div>
                        </Popup>
                      </Marker>

                      {workerOriginCoords && selected.engagementType === 'once_off' && (
                        <Marker position={workerOriginCoords} icon={customMarker}>
                          <Popup>
                            <div className="text-slate-900 font-bold text-xs">
                              🚩 Worker Start Location
                            </div>
                          </Popup>
                        </Marker>
                      )}

                      {(trackingState.trackingAllowed || isWorker) && workerCurrentCoords && (
                        <>
                          <Marker position={workerCurrentCoords} icon={graduateLiveMarker}>
                            <Popup>
                              <div className="text-slate-900 font-bold text-xs">
                                🎓 {selected.workerName} (Live Position)
                              </div>
                            </Popup>
                          </Marker>
                          <Polyline
                            positions={[workerCurrentCoords, hireCoords]}
                            pathOptions={{ color: '#06b6d4', weight: 3, dashArray: '8, 8' }}
                          />
                        </>
                      )}

                      {routeTrailPoints.length >= 2 && (trackingState.trackingAllowed || isWorker) && (
                        <Polyline
                          positions={routeTrailPoints}
                          pathOptions={{ color: '#10b981', weight: 4, opacity: 0.85 }}
                        />
                      )}
                    </MapContainer>
                  </div>
                </div>
              )}
            </GlassCard>

            {/* In-Built Communication & Everyday Feedback */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* In-Built Chat */}
              <GlassCard className="flex flex-col space-y-3">
                <div>
                  <h3 className="text-lg font-bold text-white">In-App Communication</h3>
                  <p className="text-[11px] text-slate-400">
                    Sends instant in-app alert + queues SMS/Email notification (SMS/Email disabled for now).
                  </p>
                </div>

                <div className="flex-1 min-h-[240px] max-h-[320px] overflow-y-auto space-y-2.5 bg-slate-950/50 border border-slate-800 rounded-xl p-3">
                  {(selected.messages || []).map((msg, idx) => {
                    if (msg.senderRole === 'system') {
                      return (
                        <div key={idx} className="text-center text-[11px] text-slate-400 bg-slate-900/70 rounded-lg px-3 py-1.5 border border-slate-800">
                          {msg.text}
                        </div>
                      );
                    }
                    const mine = String(msg.senderUserId) === String(user?.id);
                    return (
                      <div key={idx} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`max-w-[85%] rounded-xl px-3 py-2 text-xs ${
                            mine
                              ? 'bg-cyan-600/30 border border-cyan-500/40 text-white'
                              : 'bg-slate-800 border border-slate-700 text-slate-200'
                          }`}
                        >
                          <div className="font-bold text-[10px] text-cyan-300 mb-0.5">{msg.senderName}</div>
                          <div className="whitespace-pre-line">{msg.text}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form onSubmit={handleChatSubmit} className="flex gap-2">
                  <Input
                    className="!py-2 text-xs"
                    placeholder="Write a message in-app..."
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                  />
                  <Button primary type="submit" className="!py-2 !px-4 text-xs shrink-0">
                    Send
                  </Button>
                </form>
              </GlassCard>

              {/* Everyday Feedback */}
              <GlassCard className="flex flex-col space-y-3">
                <div>
                  <h3 className="text-lg font-bold text-white">Everyday Progress & Feedback</h3>
                  <p className="text-[11px] text-slate-400">
                    {selected.engagementType === 'ongoing'
                      ? 'Log daily feedback for every working day of the ongoing job.'
                      : 'Record daily check-in or job completion feedback.'}
                  </p>
                </div>

                <form onSubmit={handleFeedbackSubmit} className="space-y-2.5 bg-slate-900/60 border border-slate-700/70 rounded-xl p-3">
                  <div className="grid grid-cols-3 gap-2">
                    <Input
                      type="date"
                      className="!py-1.5 text-xs"
                      value={feedbackDate}
                      onChange={(e) => setFeedbackDate(e.target.value)}
                    />
                    <Select
                      className="!py-1.5 text-xs"
                      value={feedbackRating}
                      onChange={(e) => setFeedbackRating(Number(e.target.value))}
                    >
                      <option value={5}>5 ★</option>
                      <option value={4}>4 ★</option>
                      <option value={3}>3 ★</option>
                      <option value={2}>2 ★</option>
                      <option value={1}>1 ★</option>
                    </Select>
                    <Select
                      className="!py-1.5 text-xs"
                      value={feedbackTag}
                      onChange={(e) => setFeedbackTag(e.target.value)}
                    >
                      <option value="on_track">On Track</option>
                      <option value="great_progress">Great Progress</option>
                      <option value="completed_day">Day Completed</option>
                      <option value="needs_attention">Needs Attention</option>
                    </Select>
                  </div>
                  <Textarea
                    rows="2"
                    className="!py-1.5 text-xs"
                    required
                    placeholder="Write today's feedback / work progress note..."
                    value={feedbackComment}
                    onChange={(e) => setFeedbackComment(e.target.value)}
                  />
                  <Button variant="emerald" type="submit" className="w-full !py-1.5 text-xs">
                    Save Daily Feedback
                  </Button>
                </form>

                <div className="flex-1 max-h-[210px] overflow-y-auto space-y-2 pr-1">
                  {(!selected.dailyFeedback || selected.dailyFeedback.length === 0) ? (
                    <p className="text-xs text-slate-500 text-center py-4">No daily feedback logged yet.</p>
                  ) : (
                    [...selected.dailyFeedback]
                      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
                      .map((fb, idx) => (
                        <div key={idx} className="bg-slate-950/60 border border-slate-800 rounded-lg p-2.5 text-xs space-y-1">
                          <div className="flex flex-wrap justify-between items-center gap-1">
                            <span className="font-bold text-cyan-300">
                              📅 {fb.date} · {fb.authorName} ({fb.authorRole})
                            </span>
                            <div className="flex items-center gap-1.5">
                              <Badge color={fb.statusTag === 'needs_attention' ? 'amber' : 'emerald'}>
                                {FEEDBACK_TAG_LABELS[fb.statusTag] || 'On Track'}
                              </Badge>
                              <span className="text-yellow-400 font-bold">{'⭐'.repeat(fb.rating || 5)}</span>
                            </div>
                          </div>
                          <p className="text-slate-300">{fb.comment}</p>
                        </div>
                      ))
                  )}
                </div>
              </GlassCard>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
