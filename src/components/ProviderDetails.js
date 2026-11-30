import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import { GlassCard, Badge, Select, Button, calculateAvgRating, formatRate, cleanWhatsappUrl } from './ui';
import {
  graduateLiveMarker,
  providerCurrentMarker,
  TALENT_TYPE_LABELS,
  AVAILABILITY_LABELS,
  WORK_MODE_LABELS,
  calculateDistanceKm,
  estimateEtaMinutes,
  formatTimeAgo
} from '../constants';

export default function ProviderDetails({
  provider,
  providerPosition,
  onRefreshProviderGps,
  user,
  onBack,
  reviewText,
  setReviewText,
  reviewRating,
  setReviewRating,
  onSubmitReview
}) {
  if (!provider) return null;

  const avg = calculateAvgRating(provider.recommendations);
  const generalWa = cleanWhatsappUrl(
    provider.whatsappNumber,
    `Hi ${provider.name}, I saw your ${provider.category} profile on MotswanaMarket and have a piece job I'd like to discuss.`
  );

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <button onClick={onBack} className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-2">
        ← Back to Talent Directory
      </button>

      <GlassCard className="flex flex-col md:flex-row gap-8 items-start">
        {provider.avatarUrl ? (
          <img
            src={provider.avatarUrl}
            alt={provider.name}
            className="w-28 h-28 md:w-32 md:h-32 rounded-2xl object-cover border-4 border-cyan-500/30 shrink-0"
          />
        ) : (
          <div className="w-28 h-28 md:w-32 md:h-32 rounded-2xl bg-slate-800 border-4 border-cyan-500/30 flex items-center justify-center text-5xl shrink-0">
            {provider.talentType === 'builder' || provider.talentType === 'tradesperson' ? '🛠️' : '🎓'}
          </div>
        )}

        <div className="flex-1 w-full">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <h1 className="text-3xl md:text-4xl font-black text-white">{provider.name}</h1>
                <Badge color={provider.is_available ? 'emerald' : 'rose'}>
                  {provider.is_available ? (AVAILABILITY_LABELS[provider.availabilityMode] || 'Available') : 'Offline'}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-2 mb-3">
                <Badge color="blue">{provider.category}</Badge>
                <Badge color="purple">{TALENT_TYPE_LABELS[provider.talentType] || 'Graduate / Pro'}</Badge>
                <Badge color="slate">{WORK_MODE_LABELS[provider.workPreference] || 'On-Site'}</Badge>
                <Badge color="emerald">0% Platform Fee</Badge>
              </div>
            </div>

            <div className="sm:text-right bg-slate-900/50 border border-slate-700/60 rounded-xl px-4 py-3 shrink-0">
              <div className="text-2xl text-emerald-300 font-black">{formatRate(provider.hourlyRate, provider.rateType)}</div>
              <div className="text-sm text-yellow-400 font-bold mt-1">
                ⭐ {avg} <span className="text-slate-400 font-normal">({provider.recommendations?.length || 0} reviews)</span>
              </div>
              <div className="text-xs text-slate-400 mt-1">
                👁️ {provider.views || 0} views · ✓ {provider.completedGigs || 0} completed gigs
              </div>
            </div>
          </div>

          {(provider.qualification || provider.university) && (
            <div className="bg-slate-900/60 border border-cyan-500/20 rounded-xl p-4 mb-4">
              <div className="text-xs uppercase tracking-wider text-cyan-400 font-bold mb-1">Academic & Trade Credentials</div>
              <div className="text-white font-semibold">
                {provider.qualification || 'Qualified Specialist'}
                {provider.graduationYear ? ` (Class of ${provider.graduationYear})` : ''}
              </div>
              {provider.university && <div className="text-sm text-slate-300">{provider.university}</div>}
            </div>
          )}

          <p className="text-slate-300 text-base leading-relaxed mb-5">
            {provider.description || 'Available for quick piece jobs, technical support, and short-term engagements.'}
          </p>

          {provider.skills && provider.skills.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-5">
              {provider.skills.map((s, idx) => (
                <span key={idx} className="px-3 py-1 rounded-lg bg-slate-900/80 border border-slate-700 text-xs font-medium text-slate-200">
                  {s}
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            {generalWa && (
              <a
                href={generalWa}
                target="_blank"
                rel="noreferrer"
                className="bg-[#25D366]/20 hover:bg-[#25D366]/30 text-[#25D366] border border-[#25D366]/50 px-5 py-2.5 rounded-lg font-bold text-sm"
              >
                💬 Hire / Quote via WhatsApp
              </a>
            )}
            {provider.facebookLink && (
              <a
                href={provider.facebookLink}
                target="_blank"
                rel="noreferrer"
                className="bg-[#1877F2]/20 hover:bg-[#1877F2]/30 text-[#1877F2] border border-[#1877F2]/50 px-5 py-2.5 rounded-lg font-bold text-sm"
              >
                Facebook / Portfolio
              </a>
            )}
          </div>
        </div>
      </GlassCard>

      {/* Pre-scoped Micro-Service Packages (Fiverr / TaskRabbit style) */}
      {provider.servicePackages && provider.servicePackages.length > 0 && (
        <GlassCard>
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="text-xl font-bold text-white">Pre-Scoped Piece-Job Packages</h3>
              <p className="text-sm text-slate-400">Clear fixed-scope deliverables with upfront BWP pricing.</p>
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {provider.servicePackages.map((pkg, idx) => {
              const pkgWa = cleanWhatsappUrl(
                provider.whatsappNumber,
                `Hi ${provider.name}, I'd like to book your "${pkg.title}" package (P${pkg.price}) from MotswanaMarket.`
              );
              return (
                <div key={idx} className="bg-slate-900/60 border border-slate-700 rounded-xl p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start gap-2 mb-2">
                      <h4 className="font-bold text-white">{pkg.title}</h4>
                      <span className="text-emerald-300 font-black whitespace-nowrap">P{pkg.price}</span>
                    </div>
                    {pkg.turnaround && <div className="text-xs text-cyan-400 mb-2">⏱ Turnaround: {pkg.turnaround}</div>}
                    {pkg.description && <p className="text-sm text-slate-300 mb-3">{pkg.description}</p>}
                  </div>
                  {pkgWa && (
                    <a
                      href={pkgWa}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block text-center bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 px-4 py-2 rounded-lg text-xs font-bold"
                    >
                      Book Package via WhatsApp →
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </GlassCard>
      )}

      {/* Verified Academic / Capstone & Field Portfolio */}
      {provider.capstoneProjects && provider.capstoneProjects.length > 0 && (
        <GlassCard>
          <h3 className="text-xl font-bold text-white mb-1">Academic Capstone & Practical Projects</h3>
          <p className="text-sm text-slate-400 mb-4">University theses, prototypes, and hands-on site work demonstrating applied capability.</p>
          <div className="grid md:grid-cols-2 gap-4">
            {provider.capstoneProjects.map((proj, idx) => (
              <div key={idx} className="bg-slate-900/60 border border-slate-700 rounded-xl p-4 space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <h4 className="font-bold text-white">{proj.title}</h4>
                  {proj.link && (
                    <a href={proj.link} target="_blank" rel="noreferrer" className="text-xs text-cyan-400 hover:underline shrink-0">
                      View ↗
                    </a>
                  )}
                </div>
                {proj.tools && <div className="text-xs text-blue-300 font-medium">Tools: {proj.tools}</div>}
                {proj.summary && <p className="text-sm text-slate-300">{proj.summary}</p>}
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        <GlassCard>
          <h3 className="text-xl font-bold text-white mb-5">Client Endorsements & Reviews</h3>
          <div className="space-y-4 max-h-80 overflow-y-auto pr-2">
            {!provider.recommendations || provider.recommendations.length === 0 ? (
              <p className="text-slate-500">No reviews yet. Hire for a piece job and leave the first endorsement!</p>
            ) : (
              provider.recommendations.map((r, i) => (
                <div key={i} className="bg-slate-900/50 p-4 rounded-xl border border-slate-700">
                  <div className="flex justify-between mb-1.5">
                    <span className="font-bold text-cyan-400 text-sm">{r.reviewerName}</span>
                    <span className="text-yellow-400 text-sm">{'⭐'.repeat(r.rating)}</span>
                  </div>
                  <p className="text-slate-300 text-sm">{r.text}</p>
                </div>
              ))
            )}
          </div>

          {user && user.id !== provider.userId ? (
            <form onSubmit={onSubmitReview} className="mt-6 pt-5 border-t border-slate-700">
              <h4 className="font-bold text-white mb-3">Leave a Review</h4>
              <div className="flex items-center gap-4 mb-3">
                <span className="text-slate-400 text-sm">Rating:</span>
                <Select value={reviewRating} onChange={(e) => setReviewRating(Number(e.target.value))} className="!w-32 !py-2">
                  <option value={5}>5 Stars</option>
                  <option value={4}>4 Stars</option>
                  <option value={3}>3 Stars</option>
                  <option value={2}>2 Stars</option>
                  <option value={1}>1 Star</option>
                </Select>
              </div>
              <textarea
                className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg p-3 mb-3 text-sm"
                rows="3"
                placeholder="How was their turnaround, skill, and professionalism?"
                required
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
              />
              <Button primary type="submit" className="w-full">
                Submit Endorsement
              </Button>
            </form>
          ) : user && user.id === provider.userId ? (
            <p className="mt-6 pt-5 border-t border-slate-700 text-center text-slate-500 italic text-sm">
              You cannot review your own profile.
            </p>
          ) : (
            <p className="mt-6 pt-5 border-t border-slate-700 text-center text-slate-400 text-sm">
              Log in to leave a review or endorsement.
            </p>
          )}
        </GlassCard>

        {provider.location && provider.location.coordinates && (() => {
          const gradCoords = [provider.location.coordinates[1], provider.location.coordinates[0]];
          const distKm = providerPosition
            ? calculateDistanceKm(providerPosition[0], providerPosition[1], gradCoords[0], gradCoords[1])
            : null;
          const etaMin = estimateEtaMinutes(distKm);
          return (
            <GlassCard className="flex flex-col space-y-3">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div>
                  <h3 className="text-xl font-bold text-white">Active Location & Distance</h3>
                  <p className="text-xs text-slate-400">
                    {provider.isLiveTracking ? `🟢 Live GPS (${formatTimeAgo(provider.lastLocationUpdatedAt)})` : 'Pinned Location'}
                    {distKm !== null && ` · ${distKm.toFixed(1)} km away (~${etaMin} min)`}
                  </p>
                </div>
                {onRefreshProviderGps && (
                  <button
                    type="button"
                    onClick={onRefreshProviderGps}
                    className="px-2.5 py-1 rounded bg-blue-600/25 hover:bg-blue-600/40 text-blue-200 border border-blue-500/40 text-xs font-bold"
                  >
                    📍 My Location
                  </button>
                )}
              </div>
              <div className="flex-1 rounded-xl overflow-hidden border border-slate-700 min-h-[300px]">
                <MapContainer center={gradCoords} zoom={12} style={{ height: '100%', width: '100%' }}>
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <Marker position={gradCoords} icon={graduateLiveMarker}>
                    <Popup>
                      <div className="text-slate-900 font-bold text-xs">{provider.name} (Active Location)</div>
                    </Popup>
                  </Marker>
                  {providerPosition && (
                    <>
                      <Marker position={providerPosition} icon={providerCurrentMarker}>
                        <Popup>
                          <div className="text-slate-900 font-bold text-xs">📍 Your Current Location</div>
                        </Popup>
                      </Marker>
                      <Polyline
                        positions={[providerPosition, gradCoords]}
                        pathOptions={{ color: '#06b6d4', weight: 3, dashArray: '8, 8' }}
                      />
                    </>
                  )}
                </MapContainer>
              </div>
            </GlassCard>
          );
        })()}
      </div>
    </div>
  );
}
