import React, { useState } from 'react';
import { GlassCard, Badge, Button, calculateAvgRating, formatRate, cleanWhatsappUrl } from './ui';
import {
  TALENT_TYPE_LABELS,
  GIG_TYPE_LABELS,
  calculateDistanceKm,
  estimateEtaMinutes,
  formatTimeAgo
} from '../constants';
import LiveRadarMap from './LiveRadarMap';

const appStatusColor = (status) => {
  if (status === 'accepted') return 'emerald';
  if (status === 'shortlisted') return 'cyan';
  if (status === 'declined') return 'rose';
  return 'amber';
};

export default function Dashboard({
  user,
  myProviders,
  myPostedGigs,
  myAppliedGigs,
  currentPosition,
  onRefreshGps,
  onShareLiveLocation,
  onUpdateGigLocation,
  onNewProfile,
  onNewGig,
  onToggleAvailability,
  onEditProfile,
  onViewProfile,
  onUpdateApplicationStatus,
  onUpdateGigStatus
}) {
  const [tab, setTab] = useState(
    user?.role === 'client' && myProviders.length === 0 ? 'postedGigs' : 'profiles'
  );
  const [openMapGigId, setOpenMapGigId] = useState(null);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h2 className="text-3xl md:text-4xl font-black text-white">My Workspace & Dashboard</h2>
          <p className="text-slate-400 text-sm mt-1">
            Manage your availability, track piece-job quotes, and hire graduates or builders.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button onClick={onNewGig}>+ Post Piece Job</Button>
          <Button primary onClick={onNewProfile}>+ Create Talent Profile</Button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        <button
          onClick={() => setTab('profiles')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
            tab === 'profiles'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
              : 'text-slate-400 hover:text-white bg-slate-900/50'
          }`}
        >
          My Talent Profiles ({myProviders.length})
        </button>
        <button
          onClick={() => setTab('appliedGigs')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
            tab === 'appliedGigs'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
              : 'text-slate-400 hover:text-white bg-slate-900/50'
          }`}
        >
          My Piece-Job Quotes ({myAppliedGigs.length})
        </button>
        <button
          onClick={() => setTab('postedGigs')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
            tab === 'postedGigs'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
              : 'text-slate-400 hover:text-white bg-slate-900/50'
          }`}
        >
          My Posted Piece Jobs ({myPostedGigs.length})
        </button>
      </div>

      {tab === 'profiles' && (
        <div className="grid gap-5">
          {myProviders.length === 0 ? (
            <GlassCard className="text-center py-12 space-y-3">
              <div className="text-4xl">🎓</div>
              <h3 className="text-xl font-bold text-white">No Talent Profile Yet</h3>
              <p className="text-slate-400 text-sm max-w-md mx-auto">
                Are you a graduate, post-grad, engineer, or builder looking for quick piece jobs? Create your profile so clients nearby can find and book you.
              </p>
              <Button primary onClick={onNewProfile}>Create Talent Profile</Button>
            </GlassCard>
          ) : (
            myProviders.map((p) => (
              <GlassCard key={p._id} className="flex flex-col md:flex-row gap-6 items-center">
                {p.avatarUrl ? (
                  <img src={p.avatarUrl} alt={p.name} className="w-20 h-20 rounded-full object-cover border-2 border-cyan-500 shrink-0" />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-slate-800 border-2 border-cyan-500 flex justify-center items-center text-3xl shrink-0">
                    🎓
                  </div>
                )}

                <div className="flex-1 text-center md:text-left">
                  <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                    <h3 className="text-xl font-bold text-white">{p.name}</h3>
                    <Badge color="purple">{TALENT_TYPE_LABELS[p.talentType] || 'Graduate'}</Badge>
                    <Badge color="emerald">{formatRate(p.hourlyRate, p.rateType)}</Badge>
                  </div>
                  <p className="text-cyan-400 font-medium text-sm mt-1">
                    {p.category} {p.qualification ? `· ${p.qualification}` : ''}
                  </p>
                  {p.is_available && (
                    <p className="text-xs text-emerald-300 mt-1">
                      {p.isLiveTracking
                        ? `🟢 Live GPS Active (${formatTimeAgo(p.lastLocationUpdatedAt)})`
                        : '📍 Visible to nearby job providers'}
                    </p>
                  )}
                </div>

                <div className="flex gap-5 text-center">
                  <div>
                    <div className="text-2xl font-black text-white">{p.views || 0}</div>
                    <div className="text-[11px] text-slate-400 uppercase tracking-wider">Views</div>
                  </div>
                  <div>
                    <div className="text-2xl font-black text-yellow-400">{calculateAvgRating(p.recommendations)}</div>
                    <div className="text-[11px] text-slate-400 uppercase tracking-wider">Rating</div>
                  </div>
                  <div>
                    <div className="text-2xl font-black text-emerald-400">{p.completedGigs || 0}</div>
                    <div className="text-[11px] text-slate-400 uppercase tracking-wider">Gigs Done</div>
                  </div>
                </div>

                <div className="flex flex-col gap-2 w-full md:w-auto">
                  <button
                    onClick={() => onToggleAvailability(p._id, true)}
                    className={`px-4 py-2 rounded-lg font-bold text-xs border transition-all ${
                      p.is_available
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                        : 'bg-rose-500/20 text-rose-300 border-rose-500/50'
                    }`}
                  >
                    {p.is_available ? '● Online (Click to Go Offline)' : '○ Offline (Go Online)'}
                  </button>
                  {onShareLiveLocation && (
                    <button
                      onClick={() => onShareLiveLocation(p._id)}
                      className="px-4 py-2 bg-cyan-600/25 hover:bg-cyan-600/40 text-cyan-200 rounded-lg text-xs font-bold border border-cyan-500/40"
                    >
                      📍 Broadcast My Current GPS
                    </button>
                  )}
                  <button
                    onClick={() => onEditProfile(p)}
                    className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-xs font-bold border border-slate-600"
                  >
                    Edit Credentials & Packages
                  </button>
                  <button
                    onClick={() => onViewProfile(p._id)}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold"
                  >
                    View Public Profile
                  </button>
                </div>
              </GlassCard>
            ))
          )}
        </div>
      )}

      {tab === 'appliedGigs' && (
        <div className="grid gap-5">
          {myAppliedGigs.length === 0 ? (
            <GlassCard className="text-center py-12">
              <p className="text-slate-400">You haven't submitted quotes on any piece jobs yet. Browse the Piece-Job Board to apply!</p>
            </GlassCard>
          ) : (
            myAppliedGigs.map((gig) => {
              const myApp = gig.applications?.find((a) => String(a.applicantUserId) === String(user.id));
              const posterWa = cleanWhatsappUrl(
                gig.posterContact,
                `Hi ${gig.posterName}, following up on my quote for "${gig.title}" on MotswanaMarket.`
              );
              return (
                <GlassCard key={gig._id} className="space-y-3">
                  <div className="flex flex-wrap justify-between items-start gap-3">
                    <div>
                      <div className="flex flex-wrap gap-2 mb-1">
                        <Badge color="cyan">{GIG_TYPE_LABELS[gig.gigType] || 'Piece Job'}</Badge>
                        <Badge color={appStatusColor(myApp?.status)}>
                          Quote Status: {(myApp?.status || 'pending').toUpperCase()}
                        </Badge>
                      </div>
                      <h3 className="text-xl font-bold text-white">{gig.title}</h3>
                      <p className="text-xs text-slate-400">
                        Poster: {gig.posterName} · 📍 {gig.locationName} · Job Status: {gig.status}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-black text-emerald-300">
                        Your Quote: {myApp?.proposedBudget > 0 ? `P${myApp.proposedBudget}` : 'Negotiable'}
                      </div>
                      <div className="text-xs text-slate-400">Turnaround: {myApp?.estimatedTime || gig.duration}</div>
                    </div>
                  </div>
                  <p className="text-sm text-slate-300 bg-slate-900/50 border border-slate-700 rounded-lg p-3">
                    "{myApp?.pitch}"
                  </p>
                  {posterWa && (myApp?.status === 'shortlisted' || myApp?.status === 'accepted') && (
                    <a
                      href={posterWa}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block bg-[#25D366]/20 text-[#25D366] border border-[#25D366]/40 px-4 py-2 rounded-lg text-xs font-bold"
                    >
                      💬 Message Client on WhatsApp
                    </a>
                  )}
                </GlassCard>
              );
            })
          )}
        </div>
      )}

      {tab === 'postedGigs' && (
        <div className="grid gap-6">
          {myPostedGigs.length === 0 ? (
            <GlassCard className="text-center py-12 space-y-3">
              <p className="text-slate-400">You haven't posted any piece jobs yet.</p>
              <Button primary onClick={onNewGig}>Post a Piece Job</Button>
            </GlassCard>
          ) : (
            myPostedGigs.map((gig) => (
              <GlassCard key={gig._id} className="space-y-4">
                <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                  <div>
                    <div className="flex flex-wrap gap-2 mb-1.5">
                      <Badge color="cyan">{GIG_TYPE_LABELS[gig.gigType] || 'Piece Job'}</Badge>
                      <Badge color={gig.status === 'open' ? 'emerald' : gig.status === 'completed' ? 'blue' : 'amber'}>
                        {gig.status.toUpperCase()}
                      </Badge>
                    </div>
                    <h3 className="text-xl font-bold text-white">{gig.title}</h3>
                    <p className="text-xs text-slate-400">
                      {gig.category} · Budget: {gig.budget > 0 ? `P${gig.budget}` : 'Negotiable'} · {gig.applications?.length || 0} Quotes
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setOpenMapGigId(openMapGigId === gig._id ? null : gig._id)}
                      className="px-3 py-1.5 rounded-lg bg-blue-600/25 hover:bg-blue-600/40 text-blue-200 border border-blue-500/40 text-xs font-bold"
                    >
                      {openMapGigId === gig._id ? 'Hide Live Map' : '📍 Live Map: Me vs Graduates'}
                    </button>
                    {gig.status === 'open' && (
                      <button
                        onClick={() => onUpdateGigStatus(gig._id, 'filled')}
                        className="px-3 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 text-xs font-bold"
                      >
                        ✓ Mark Filled
                      </button>
                    )}
                    {gig.status !== 'completed' && (
                      <button
                        onClick={() => onUpdateGigStatus(gig._id, 'completed')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold"
                      >
                        ✓ Mark Done / Completed
                      </button>
                    )}
                    {gig.status === 'open' && (
                      <button
                        onClick={() => onUpdateGigStatus(gig._id, 'closed')}
                        className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-bold"
                      >
                        Close Job
                      </button>
                    )}
                  </div>
                </div>

                {openMapGigId === gig._id && (() => {
                  const providerCoords =
                    currentPosition ||
                    (gig.location?.coordinates?.length === 2
                      ? [gig.location.coordinates[1], gig.location.coordinates[0]]
                      : null);
                  const applicantPins = (gig.applications || [])
                    .map((app) => {
                      const prof = typeof app.applicantProviderId === 'object' ? app.applicantProviderId : null;
                      if (!prof?.location?.coordinates?.length) return null;
                      return {
                        _id: app._id,
                        profileId: prof._id,
                        name: app.applicantName || prof.name,
                        category: prof.category || gig.category,
                        qualification: app.applicantQualification || prof.qualification,
                        talentType: prof.talentType,
                        location: prof.location,
                        is_available: prof.is_available,
                        isLiveTracking: prof.isLiveTracking,
                        lastLocationUpdatedAt: prof.lastLocationUpdatedAt,
                        whatsappNumber: app.applicantWhatsapp || prof.whatsappNumber,
                        hourlyRate: prof.hourlyRate,
                        rateType: prof.rateType,
                        proposedBudget: app.proposedBudget
                      };
                    })
                    .filter(Boolean);

                  return (
                    <div className="pt-2">
                      <LiveRadarMap
                        providerPosition={providerCoords}
                        providerLabel="Your Current Location (Job Provider)"
                        graduates={applicantPins}
                        onRefreshProviderGps={() => {
                          if (onUpdateGigLocation) onUpdateGigLocation(gig._id);
                          else if (onRefreshGps) onRefreshGps();
                        }}
                        onSelectGraduateProfile={onViewProfile}
                        heightClass="h-[360px]"
                      />
                    </div>
                  );
                })()}

                <div className="border-t border-slate-700/60 pt-4 space-y-3">
                  <h4 className="text-xs uppercase tracking-wider text-slate-400 font-bold">
                    Incoming Quotes & Applicants ({gig.applications?.length || 0})
                  </h4>
                  {!gig.applications || gig.applications.length === 0 ? (
                    <p className="text-sm text-slate-500">Waiting for graduates, engineers, or builders to send quotes...</p>
                  ) : (
                    gig.applications.map((app) => {
                      const prof = typeof app.applicantProviderId === 'object' ? app.applicantProviderId : null;
                      const profId = prof?._id || app.applicantProviderId;
                      const providerRefPos =
                        currentPosition ||
                        (gig.location?.coordinates?.length === 2
                          ? [gig.location.coordinates[1], gig.location.coordinates[0]]
                          : null);
                      const distKm =
                        providerRefPos && prof?.location?.coordinates?.length === 2
                          ? calculateDistanceKm(
                              providerRefPos[0],
                              providerRefPos[1],
                              prof.location.coordinates[1],
                              prof.location.coordinates[0]
                            )
                          : null;
                      const etaMin = estimateEtaMinutes(distKm);
                      const waUrl = cleanWhatsappUrl(
                        app.applicantWhatsapp || prof?.whatsappNumber,
                        `Hi ${app.applicantName}, regarding your quote on "${gig.title}" on MotswanaMarket.`
                      );
                      return (
                        <div key={app._id} className="bg-slate-900/60 border border-slate-700 rounded-xl p-4 space-y-2">
                          <div className="flex flex-wrap justify-between items-start gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-white">{app.applicantName}</span>
                                <Badge color={appStatusColor(app.status)}>{app.status.toUpperCase()}</Badge>
                                {prof?.isLiveTracking && (
                                  <Badge color="emerald">🟢 Live GPS · {formatTimeAgo(prof.lastLocationUpdatedAt)}</Badge>
                                )}
                              </div>
                              {app.applicantQualification && (
                                <div className="text-xs text-cyan-400">{app.applicantQualification}</div>
                              )}
                              {distKm !== null && (
                                <div className="text-xs text-emerald-300 font-semibold mt-0.5">
                                  📍 {distKm.toFixed(1)} km from you (~{etaMin} min)
                                </div>
                              )}
                            </div>
                            <div className="text-right text-sm">
                              <span className="font-black text-emerald-300">
                                {app.proposedBudget > 0 ? `P${app.proposedBudget}` : 'Negotiable'}
                              </span>
                              {app.estimatedTime && (
                                <span className="text-xs text-slate-400 block">⏱ {app.estimatedTime}</span>
                              )}
                            </div>
                          </div>
                          <p className="text-sm text-slate-300">{app.pitch}</p>
                          <div className="flex flex-wrap gap-2 pt-2">
                            {profId && (
                              <button
                                onClick={() => onViewProfile(profId)}
                                className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-xs font-semibold"
                              >
                                View Talent Profile
                              </button>
                            )}
                            {waUrl && (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3 py-1 rounded bg-[#25D366]/20 text-[#25D366] border border-[#25D366]/40 text-xs font-bold"
                              >
                                WhatsApp
                              </a>
                            )}
                            {gig.status === 'open' && app.status === 'pending' && (
                              <button
                                onClick={() => onUpdateApplicationStatus(gig._id, app._id, 'shortlisted')}
                                className="px-3 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-xs font-bold"
                              >
                                Shortlist
                              </button>
                            )}
                            {gig.status === 'open' && app.status !== 'accepted' && (
                              <button
                                onClick={() => onUpdateApplicationStatus(gig._id, app._id, 'accepted')}
                                className="px-3 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold"
                              >
                                Accept Quote
                              </button>
                            )}
                            {gig.status === 'open' && app.status !== 'declined' && app.status !== 'accepted' && (
                              <button
                                onClick={() => onUpdateApplicationStatus(gig._id, app._id, 'declined')}
                                className="px-3 py-1 rounded bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-bold"
                              >
                                Decline
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </GlassCard>
            ))
          )}
        </div>
      )}
    </div>
  );
}
