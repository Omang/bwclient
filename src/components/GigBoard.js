import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import { GlassCard, Badge, Input, Select, Textarea, Button, cleanWhatsappUrl } from './ui';
import {
  CATEGORIES,
  GIG_TYPE_LABELS,
  WORK_MODE_LABELS,
  TALENT_TYPE_LABELS,
  providerCurrentMarker,
  graduateLiveMarker,
  calculateDistanceKm,
  estimateEtaMinutes
} from '../constants';

export default function GigBoard({
  gigs,
  selectedGig,
  setSelectedGig,
  onSelectGig,
  onFilterGigs,
  onOpenPostGig,
  onApplyToGig,
  user,
  myProviders,
  currentPosition,
  onRefreshGps
}) {
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState('all');
  const [gigType, setGigType] = useState('all');
  const [workMode, setWorkMode] = useState('all');

  const defaultProfile = myProviders && myProviders.length > 0 ? myProviders[0] : null;
  const [applicantName, setApplicantName] = useState(defaultProfile?.name || user?.email?.split('@')[0] || '');
  const [applicantQualification, setApplicantQualification] = useState(
    defaultProfile?.qualification
      ? `${defaultProfile.qualification}${defaultProfile.university ? ` · ${defaultProfile.university}` : ''}`
      : ''
  );
  const [applicantWhatsapp, setApplicantWhatsapp] = useState(defaultProfile?.whatsappNumber || '');
  const [proposedBudget, setProposedBudget] = useState('');
  const [estimatedTime, setEstimatedTime] = useState('');
  const [pitch, setPitch] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    onFilterGigs({ keyword, category, gigType, workMode });
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (!user) return alert('Please login to submit a quote or apply.');
    await onApplyToGig(selectedGig._id, {
      applicantUserId: user.id,
      applicantProviderId: defaultProfile?._id || '',
      applicantName: applicantName || user.email,
      applicantQualification,
      applicantWhatsapp,
      proposedBudget: Number(proposedBudget) || selectedGig.budget || 0,
      estimatedTime: estimatedTime || selectedGig.duration,
      pitch,
      lng: currentPosition?.[1],
      lat: currentPosition?.[0]
    });
    setPitch('');
    setProposedBudget('');
    setEstimatedTime('');
  };

  if (selectedGig) {
    const alreadyApplied = user && selectedGig.applications?.some((a) => String(a.applicantUserId) === String(user.id));
    const isPoster = user && String(selectedGig.posterId) === String(user.id);
    const posterWa = cleanWhatsappUrl(
      selectedGig.posterContact,
      `Hi ${selectedGig.posterName}, I'm reaching out regarding your piece job "${selectedGig.title}" on MotswanaMarket.`
    );

    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <button onClick={() => setSelectedGig(null)} className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-2">
          ← Back to Piece-Job Board
        </button>

        <GlassCard className="space-y-5">
          <div className="flex flex-col md:flex-row justify-between items-start gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <Badge color="cyan">{GIG_TYPE_LABELS[selectedGig.gigType] || 'Piece Job'}</Badge>
                <Badge color="blue">{selectedGig.category}</Badge>
                <Badge color="slate">{WORK_MODE_LABELS[selectedGig.workMode] || 'On-Site'}</Badge>
                {selectedGig.isTryBeforeHire && <Badge color="purple">★ Try-Before-You-Hire</Badge>}
                <Badge color={selectedGig.status === 'open' ? 'emerald' : 'amber'}>
                  {selectedGig.status.toUpperCase()}
                </Badge>
              </div>
              <h1 className="text-2xl md:text-3xl font-black text-white">{selectedGig.title}</h1>
              <p className="text-sm text-slate-400">
                Posted by <span className="text-white font-semibold">{selectedGig.posterName}</span> · 📍 {selectedGig.locationName || 'Botswana'} · ⏱ {selectedGig.duration}
              </p>
            </div>

            <div className="bg-slate-900/60 border border-emerald-500/30 rounded-xl px-5 py-3 text-left md:text-right shrink-0">
              <div className="text-xs text-slate-400 uppercase tracking-wider">Budget</div>
              <div className="text-2xl font-black text-emerald-300">
                {selectedGig.budget > 0 ? `P${selectedGig.budget}` : 'Negotiable'}
              </div>
              <div className="text-xs text-slate-400 capitalize">{selectedGig.budgetType} · 0% fee</div>
            </div>
          </div>

          <div className="border-t border-slate-700/60 pt-4">
            <h3 className="text-sm uppercase tracking-wider text-slate-400 font-bold mb-2">Job Scope & Deliverables</h3>
            <p className="text-slate-200 leading-relaxed whitespace-pre-line">{selectedGig.description}</p>
          </div>

          {selectedGig.skillsRequired && selectedGig.skillsRequired.length > 0 && (
            <div>
              <h3 className="text-xs uppercase tracking-wider text-slate-400 font-bold mb-2">Skills / Tools Needed</h3>
              <div className="flex flex-wrap gap-2">
                {selectedGig.skillsRequired.map((s, idx) => (
                  <span key={idx} className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-cyan-300">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-700/60 text-xs text-slate-400">
            <span>
              Target Talent: <strong className="text-slate-200">{TALENT_TYPE_LABELS[selectedGig.targetTalent] || 'Any Qualified Graduate / Builder'}</strong>
            </span>
            <span>
              {selectedGig.applications?.length || 0} Quotes Submitted · {selectedGig.views || 0} Views
            </span>
          </div>
        </GlassCard>

        <div className="grid md:grid-cols-2 gap-6">
          <GlassCard>
            <h3 className="text-xl font-bold text-white mb-4">Submit Quick Quote / Apply</h3>
            {isPoster ? (
              <p className="text-slate-400 text-sm">
                You posted this piece job. Manage incoming quotes and shortlist applicants in <strong className="text-cyan-400">My Dashboard → My Posted Piece Jobs</strong>.
              </p>
            ) : !user ? (
              <p className="text-slate-300 text-sm">
                Log in or register as a graduate, engineer, or builder to send a quick quote for this job.
              </p>
            ) : alreadyApplied ? (
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 space-y-2">
                <p className="text-emerald-300 font-bold">✓ Quote Submitted!</p>
                <p className="text-slate-300 text-sm">Track your application status anytime from your Dashboard.</p>
                {posterWa && (
                  <a
                    href={posterWa}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block mt-2 bg-[#25D366]/20 text-[#25D366] border border-[#25D366]/40 px-4 py-2 rounded-lg text-xs font-bold"
                  >
                    Follow up via WhatsApp
                  </a>
                )}
              </div>
            ) : selectedGig.status !== 'open' ? (
              <p className="text-amber-300 text-sm">This piece job is currently {selectedGig.status} and not accepting new quotes.</p>
            ) : (
              <form onSubmit={handleApplySubmit} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Your Name *</label>
                    <Input
                      required
                      value={applicantName}
                      onChange={(e) => setApplicantName(e.target.value)}
                      placeholder="Your full name"
                      className="!py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">WhatsApp Number</label>
                    <Input
                      value={applicantWhatsapp}
                      onChange={(e) => setApplicantWhatsapp(e.target.value)}
                      placeholder="2677xxxxxxx"
                      className="!py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Qualification / Trade Credential</label>
                  <Input
                    value={applicantQualification}
                    onChange={(e) => setApplicantQualification(e.target.value)}
                    placeholder="e.g. BEng Electrical · BIUST, or Certified Mason"
                    className="!py-2 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Your Quote (BWP)</label>
                    <Input
                      type="number"
                      min="0"
                      value={proposedBudget}
                      onChange={(e) => setProposedBudget(e.target.value)}
                      placeholder={selectedGig.budget ? `e.g. ${selectedGig.budget}` : 'e.g. 600'}
                      className="!py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Estimated Turnaround</label>
                    <Input
                      value={estimatedTime}
                      onChange={(e) => setEstimatedTime(e.target.value)}
                      placeholder={selectedGig.duration || 'e.g. 2 days'}
                      className="!py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Pitch / Relevant Capstone or Site Experience *</label>
                  <Textarea
                    rows="3"
                    required
                    value={pitch}
                    onChange={(e) => setPitch(e.target.value)}
                    placeholder="Explain how you will deliver this piece job and mention any relevant university projects, tools, or site experience..."
                    className="!py-2 text-sm"
                  />
                </div>

                <Button primary type="submit" className="w-full">
                  Send Quick Quote (0% Commission)
                </Button>
              </form>
            )}
          </GlassCard>

          <GlassCard className="flex flex-col space-y-3">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <div>
                <h3 className="text-xl font-bold text-white">Job Provider & Active Distance</h3>
                {selectedGig.workMode !== 'remote' && currentPosition && selectedGig.location?.coordinates?.length === 2 && (() => {
                  const jobLat = selectedGig.location.coordinates[1];
                  const jobLng = selectedGig.location.coordinates[0];
                  const km = calculateDistanceKm(currentPosition[0], currentPosition[1], jobLat, jobLng);
                  const eta = estimateEtaMinutes(km);
                  return (
                    <p className="text-xs text-cyan-300 font-semibold">
                      🚗 {km.toFixed(1)} km from your active location (~{eta} min)
                    </p>
                  );
                })()}
              </div>
              {onRefreshGps && selectedGig.workMode !== 'remote' && (
                <button
                  type="button"
                  onClick={onRefreshGps}
                  className="px-2.5 py-1 rounded bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-200 border border-emerald-500/40 text-xs font-bold"
                >
                  📍 My Active GPS
                </button>
              )}
            </div>
            {selectedGig.workMode === 'remote' ? (
              <div className="flex-1 flex flex-col items-center justify-center bg-slate-900/50 border border-slate-700 rounded-xl p-8 text-center">
                <div className="text-4xl mb-2">🌐</div>
                <div className="text-white font-bold">Remote / Digital Deliverable</div>
                <p className="text-slate-400 text-sm mt-1">Can be completed from anywhere in Botswana.</p>
              </div>
            ) : (() => {
              const jobCoords = [
                selectedGig.location?.coordinates?.[1] ?? -24.6282,
                selectedGig.location?.coordinates?.[0] ?? 25.9231
              ];
              return (
                <div className="flex-1 rounded-xl overflow-hidden border border-slate-700 min-h-[280px]">
                  <MapContainer center={jobCoords} zoom={12} style={{ height: '100%', width: '100%' }}>
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <Marker position={jobCoords} icon={providerCurrentMarker}>
                      <Popup>
                        <div className="text-slate-900 font-bold text-xs">
                          📍 Job Provider Location ({selectedGig.locationName || 'Job Site'})
                        </div>
                      </Popup>
                    </Marker>
                    {currentPosition && (
                      <>
                        <Marker position={currentPosition} icon={graduateLiveMarker}>
                          <Popup>
                            <div className="text-slate-900 font-bold text-xs">🎓 Your Active Location</div>
                          </Popup>
                        </Marker>
                        <Polyline
                          positions={[jobCoords, currentPosition]}
                          pathOptions={{ color: '#06b6d4', weight: 3, dashArray: '8, 8' }}
                        />
                      </>
                    )}
                  </MapContainer>
                </div>
              );
            })()}
          </GlassCard>
        </div>
      </div>
    );
  }

  const openGigs = gigs.filter(
    (g) => g.status === 'open' && !g.applications?.some((a) => a.status === 'accepted')
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-white">Piece-Job & Micro-Internship Board</h2>
          <p className="text-slate-400 text-sm mt-1">
            Short-term jobs, weekend builds, engineering tasks, and try-before-you-hire gigs for graduates & tradespeople.
          </p>
        </div>
        <Button primary onClick={onOpenPostGig}>
          + Post a Piece Job
        </Button>
      </div>

      <GlassCard className="!p-4">
        <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <Input
            className="md:col-span-4 !py-2.5 text-sm"
            placeholder="Search job title, skill (AutoCAD, Python, Paving)..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <Select className="md:col-span-3 !py-2.5 text-sm" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">All Disciplines</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
          <Select className="md:col-span-2 !py-2.5 text-sm" value={gigType} onChange={(e) => setGigType(e.target.value)}>
            <option value="all">All Gig Types</option>
            <option value="piece_job">Quick Piece Job</option>
            <option value="weekend_gig">Weekend Gig</option>
            <option value="short_term">Short-Term</option>
            <option value="micro_internship">Micro-Internship</option>
          </Select>
          <Select className="md:col-span-2 !py-2.5 text-sm" value={workMode} onChange={(e) => setWorkMode(e.target.value)}>
            <option value="all">Any Mode</option>
            <option value="onsite">On-Site</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
          </Select>
          <Button primary type="submit" className="md:col-span-1 !px-3 !py-2.5 text-sm">
            Filter
          </Button>
        </form>
      </GlassCard>

      {openGigs.length === 0 ? (
        <GlassCard className="text-center py-14 space-y-3">
          <div className="text-4xl">📋</div>
          <h3 className="text-xl font-bold text-white">No open piece jobs match your filters yet</h3>
          <p className="text-slate-400 text-sm">Need a quick CAD drawing, solar check, code script, or building repair? Post a piece job in seconds.</p>
          <Button primary onClick={onOpenPostGig}>Post the First Piece Job</Button>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {openGigs.map((g) => (
            <GlassCard
              key={g._id}
              onClick={() => onSelectGig(g._id)}
              className="flex flex-col hover:-translate-y-1.5 hover:border-cyan-500/50 transition-all cursor-pointer"
            >
              <div className="flex justify-between items-start gap-2 mb-3">
                <div className="flex flex-wrap gap-1.5">
                  <Badge color={g.gigType === 'micro_internship' ? 'purple' : 'cyan'}>
                    {GIG_TYPE_LABELS[g.gigType] || 'Piece Job'}
                  </Badge>
                  {g.isTryBeforeHire && <Badge color="amber">Try-Before-Hire</Badge>}
                </div>
                <span className="text-emerald-300 font-black text-base shrink-0">
                  {g.budget > 0 ? `P${g.budget}` : 'Negotiable'}
                </span>
              </div>

              <h3 className="text-lg font-bold text-white mb-1 line-clamp-2">{g.title}</h3>
              <p className="text-xs text-cyan-400 font-medium mb-2">{g.category}</p>
              <p className="text-slate-400 text-sm line-clamp-2 mb-4 flex-1">{g.description}</p>

              {g.skillsRequired && g.skillsRequired.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {g.skillsRequired.slice(0, 3).map((s, idx) => (
                    <span key={idx} className="text-[11px] px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                      {s}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-auto pt-3 border-t border-slate-700/50 flex justify-between items-center text-xs text-slate-400">
                <span>📍 {g.workMode === 'remote' ? 'Remote' : g.locationName || 'Botswana'} · {g.duration}</span>
                <span className="text-cyan-300 font-semibold">{g.applications?.length || 0} quotes</span>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
