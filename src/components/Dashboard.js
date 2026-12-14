import React, { useState } from 'react';
import { GlassCard, Badge, Button, calculateAvgRating, formatRate } from './ui';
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
  engagementsCount = 0,
  currentPosition,
  onRefreshGps,
  onShareLiveLocation,
  onUpdateGigLocation,
  onNewProfile,
  onNewGig,
  onOpenEngagements,
  onEngageApplicant,
  onToggleAvailability,
  onEditProfile,
  onViewProfile,
  onUpdateApplicationStatus,
  onUpdateGigStatus,
  onExtendGigDeadline
}) {
  const [tab, setTab] = useState(
    user?.role === 'client' && myProviders.length === 0 ? 'postedGigs' : 'profiles'
  );
  const [postedFolder, setPostedFolder] = useState('active'); // 'active' | 'archive'
  const [extendDates, setExtendDates] = useState({});
  const [openMapGigId, setOpenMapGigId] = useState(null);

  const todayStr = new Date().toISOString().slice(0, 10);
  const defaultExtendStr = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const isGigArchived = (gig) =>
    Boolean(gig.isArchived) || ['expired_archived', 'done', 'completed', 'closed'].includes(gig.status);

  const activePostedGigs = myPostedGigs.filter((g) => !isGigArchived(g));
  const archivedPostedGigs = myPostedGigs.filter((g) => isGigArchived(g));
  const visiblePostedGigs = postedFolder === 'archive' ? archivedPostedGigs : activePostedGigs;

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
          {onOpenEngagements && (
            <Button variant="emerald" onClick={onOpenEngagements}>
              🤝 Engagements & Tracking ({engagementsCount})
            </Button>
          )}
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
              return (
                <GlassCard key={gig._id} className="space-y-3">
                  <div className="flex flex-wrap justify-between items-start gap-3">
                    <div>
                      <div className="flex flex-wrap gap-2 mb-1">
                        <Badge color="cyan">{GIG_TYPE_LABELS[gig.gigType] || 'Piece Job'}</Badge>
                        <Badge color={appStatusColor(myApp?.status)}>
                          Quote Status: {(myApp?.status || 'pending').toUpperCase()}
                        </Badge>
                        {(gig.isRedFlagged || gig.status === 'engaged_removed') && (
                          <Badge color="rose">🚩 Removed from Public · Engaged Team Only (Until Done)</Badge>
                        )}
                      </div>
                      <h3 className="text-xl font-bold text-white">{gig.title}</h3>
                      <p className="text-xs text-slate-400">
                        Poster: {gig.posterName} · 📍 {gig.locationName} · Job Status: {gig.status.replace('_', ' ')}
                        {gig.expiresAt && ` · ⏳ Deadline: ${new Date(gig.expiresAt).toLocaleDateString()}`}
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
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 border border-slate-800 rounded-xl p-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setPostedFolder('active')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                      postedFolder === 'active'
                        ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50'
                        : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                    }`}
                  >
                    Active & Engaged ({activePostedGigs.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPostedFolder('archive')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                      postedFolder === 'archive'
                        ? 'bg-amber-500/20 text-amber-200 border-amber-500/50'
                        : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                    }`}
                  >
                    📦 Archive Folder ({archivedPostedGigs.length})
                  </button>
                </div>
                <span className="text-xs text-slate-400">
                  {postedFolder === 'archive'
                    ? 'Expired deadlines & Done jobs. Extend a deadline to re-publish or leave it in your archive.'
                    : 'Red-flagged posts are hidden from the public and visible only to engaged talent until marked Done.'}
                </span>
              </div>

              {visiblePostedGigs.length === 0 ? (
                <GlassCard className="text-center py-10">
                  <p className="text-slate-400 text-sm">
                    {postedFolder === 'archive'
                      ? 'Your Archive Folder is empty. Expired deadlines and closed/done jobs will appear here.'
                      : 'No active or engaged piece jobs right now.'}
                  </p>
                </GlassCard>
              ) : (
                visiblePostedGigs.map((gig) => {
                  const chosenExtendDate =
                    extendDates[gig._id] ||
                    (gig.expiresAt && new Date(gig.expiresAt) > new Date()
                      ? new Date(gig.expiresAt).toISOString().slice(0, 10)
                      : defaultExtendStr);
                  const isFinished = ['done', 'completed'].includes(gig.status);
                  const isExpired = gig.status === 'expired_archived';
                  const isRedFlagged = Boolean(gig.isRedFlagged || gig.status === 'engaged_removed');

                  return (
                    <GlassCard key={gig._id} className="space-y-4">
                      <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                        <div>
                          <div className="flex flex-wrap gap-2 mb-1.5">
                            <Badge color="cyan">{GIG_TYPE_LABELS[gig.gigType] || 'Piece Job'}</Badge>
                            {isRedFlagged && (
                              <Badge color="rose">🚩 RED FLAG · REMOVED FROM PUBLIC (Engaged Only)</Badge>
                            )}
                            {isExpired && <Badge color="amber">📦 EXPIRED & ARCHIVED</Badge>}
                            {gig.status === 'done' && <Badge color="blue">✓ DONE & ARCHIVED</Badge>}
                            {!isRedFlagged && !isExpired && gig.status !== 'done' && (
                              <Badge color={gig.status === 'open' ? 'emerald' : gig.status === 'completed' ? 'blue' : 'amber'}>
                                {gig.status.replace('_', ' ').toUpperCase()}
                              </Badge>
                            )}
                          </div>
                          <h3 className="text-xl font-bold text-white">{gig.title}</h3>
                          <p className="text-xs text-slate-400">
                            {gig.category} · Budget: {gig.budget > 0 ? `P${gig.budget}` : 'Negotiable'} · {gig.applications?.length || 0} Quotes
                            {gig.expiresAt && ` · ⏳ Deadline: ${new Date(gig.expiresAt).toLocaleDateString()}`}
                          </p>
                          {isRedFlagged && (
                            <p className="text-xs text-rose-300 mt-1">
                              Removed from public board because talent has been engaged. Visible only to engaged team until you close & label as Done.
                            </p>
                          )}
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
                          {!isFinished && (
                            <button
                              onClick={() => onUpdateGigStatus(gig._id, 'done')}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold"
                            >
                              ✓ Close & Label as Done
                            </button>
                          )}
                          {gig.status === 'open' && (
                            <button
                              onClick={() => onUpdateGigStatus(gig._id, 'closed')}
                              className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-bold"
                            >
                              Archive / Close
                            </button>
                          )}
                        </div>
                      </div>

                      {!isFinished && onExtendGigDeadline && (
                        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 border border-slate-700/70 rounded-xl px-3.5 py-2.5">
                          <div className="text-xs text-slate-300">
                            {isExpired
                              ? '⌛ Deadline reached — archived here. Extend the deadline to re-publish, or leave it in your archive folder:'
                              : '📅 Need more time? Extend the deadline / expiry date:'}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="date"
                              min={todayStr}
                              value={chosenExtendDate}
                              onChange={(e) =>
                                setExtendDates((prev) => ({ ...prev, [gig._id]: e.target.value }))
                              }
                              className="bg-slate-950 border border-slate-700 text-white rounded-lg px-2.5 py-1 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => onExtendGigDeadline(gig._id, chosenExtendDate)}
                              className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 text-xs font-bold"
                            >
                              {isExpired ? '📅 Extend & Re-Publish' : '📅 Extend Deadline'}
                            </button>
                          </div>
                        </div>
                      )}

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
                            {onEngageApplicant && prof && (
                              <button
                                onClick={() => onEngageApplicant(gig, app)}
                                className="px-3 py-1 rounded bg-blue-600/30 hover:bg-blue-600/50 text-blue-200 border border-blue-500/40 text-xs font-bold"
                              >
                                🤝 Engage & Track In-App
                              </button>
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
                  );
                })
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
