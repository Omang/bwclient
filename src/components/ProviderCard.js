import React from 'react';
import { GlassCard, Badge, calculateAvgRating, formatRate } from './ui';
import {
  TALENT_TYPE_LABELS,
  AVAILABILITY_LABELS,
  WORK_MODE_LABELS,
  calculateDistanceKm,
  estimateEtaMinutes,
  formatTimeAgo
} from '../constants';

const talentColor = (type) => {
  if (type === 'postgraduate') return 'purple';
  if (type === 'graduate') return 'cyan';
  if (type === 'engineer') return 'blue';
  if (type === 'builder' || type === 'tradesperson') return 'amber';
  return 'slate';
};

export default function ProviderCard({ provider: p, providerPosition, onSelect }) {
  const avg = calculateAvgRating(p.recommendations);
  const hasAcademic = Boolean(p.qualification || p.university);
  const distanceKm =
    providerPosition && p.location?.coordinates?.length === 2
      ? calculateDistanceKm(
          providerPosition[0],
          providerPosition[1],
          p.location.coordinates[1],
          p.location.coordinates[0]
        )
      : null;
  const etaMin = estimateEtaMinutes(distanceKm);

  return (
    <GlassCard
      onClick={() => onSelect(p._id)}
      className="flex flex-col hover:-translate-y-1.5 hover:border-cyan-500/50 hover:shadow-[0_10px_30px_rgba(6,182,212,0.15)] transition-all cursor-pointer group"
    >
      <div className="flex justify-between items-start gap-3 mb-3">
        <div className="flex items-center gap-3.5 min-w-0">
          {p.avatarUrl ? (
            <img
              src={p.avatarUrl}
              alt={p.name}
              className="w-14 h-14 rounded-full object-cover border-2 border-slate-700 group-hover:border-cyan-500 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-slate-800 border-2 border-slate-700 flex items-center justify-center text-xl group-hover:border-cyan-500 shrink-0">
              {p.talentType === 'builder' || p.talentType === 'tradesperson' ? '🛠️' : '🎓'}
            </div>
          )}
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-white truncate">{p.name}</h3>
            <p className="text-xs text-cyan-300 font-semibold truncate">{p.category}</p>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              <Badge color={talentColor(p.talentType)}>
                {TALENT_TYPE_LABELS[p.talentType] || 'Graduate / Pro'}
              </Badge>
              {hasAcademic && (
                <Badge color="emerald">✓ Credentialed</Badge>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end shrink-0">
          <span className="text-yellow-400 font-bold text-sm">
            ⭐ {avg}
          </span>
          <span className="text-[11px] text-slate-400">
            {p.recommendations?.length || 0} reviews
          </span>
          <span className="mt-1 text-xs font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md">
            {formatRate(p.hourlyRate, p.rateType)}
          </span>
        </div>
      </div>

      {(p.qualification || p.university) && (
        <div className="mb-2.5 text-xs text-slate-300 bg-slate-900/50 border border-slate-700/60 rounded-lg px-3 py-2">
          {p.qualification && <span className="font-semibold text-white">{p.qualification}</span>}
          {p.qualification && p.university && <span className="text-slate-500"> · </span>}
          {p.university && <span className="text-slate-300">{p.university}</span>}
          {p.graduationYear && <span className="text-slate-500"> ({p.graduationYear})</span>}
        </div>
      )}

      {p.description && (
        <p className="text-slate-400 text-sm mb-3 line-clamp-2 flex-1">{p.description}</p>
      )}

      {p.skills && p.skills.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {p.skills.slice(0, 4).map((skill, idx) => (
            <span
              key={idx}
              className="text-[11px] px-2 py-0.5 rounded bg-slate-900/80 text-slate-300 border border-slate-700"
            >
              {skill}
            </span>
          ))}
          {p.skills.length > 4 && (
            <span className="text-[11px] px-2 py-0.5 text-slate-400">+{p.skills.length - 4}</span>
          )}
        </div>
      )}

      <div className="mt-auto pt-3 border-t border-slate-700/50 flex flex-wrap justify-between items-center gap-2 text-xs">
        <div className={`flex items-center gap-1.5 font-semibold ${p.is_available ? 'text-emerald-400' : 'text-rose-400'}`}>
          <span className={`inline-flex rounded-full h-2.5 w-2.5 ${p.is_available ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
          {p.is_available ? (p.isLiveTracking ? `Live GPS · ${formatTimeAgo(p.lastLocationUpdatedAt)}` : (AVAILABILITY_LABELS[p.availabilityMode] || 'Available')) : 'Offline'}
        </div>
        <div className="flex items-center gap-3 text-slate-400">
          {distanceKm !== null && (
            <span className="text-cyan-300 font-bold">
              {distanceKm.toFixed(1)} km · ~{etaMin}m
            </span>
          )}
          <span>{WORK_MODE_LABELS[p.workPreference] || 'On-Site'}</span>
          {p.completedGigs > 0 && <span className="text-emerald-300 font-semibold">{p.completedGigs} gigs</span>}
        </div>
      </div>
    </GlassCard>
  );
}
