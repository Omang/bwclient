import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import {
  DEFAULT_COORDS,
  providerCurrentMarker,
  graduateLiveMarker,
  TALENT_TYPE_LABELS,
  calculateDistanceKm,
  estimateEtaMinutes,
  formatTimeAgo
} from '../constants';
import { Badge, formatRate, cleanWhatsappUrl } from './ui';

function FitBoundsHelper({ providerPosition, graduates, selectedId }) {
  const map = useMap();

  useEffect(() => {
    const pts = [];
    if (providerPosition && providerPosition.length === 2) {
      pts.push(providerPosition);
    }
    const targetGrads = selectedId
      ? graduates.filter((g) => g._id === selectedId)
      : graduates;

    targetGrads.forEach((g) => {
      if (g.coords && g.coords.length === 2) {
        pts.push(g.coords);
      }
    });

    if (pts.length >= 2) {
      const bounds = L.latLngBounds(pts);
      map.fitBounds(bounds, { padding: [55, 55], maxZoom: 14 });
    } else if (pts.length === 1) {
      map.setView(pts[0], 13);
    }
  }, [map, providerPosition, graduates, selectedId]);

  return null;
}

export default function LiveRadarMap({
  providerPosition,
  providerLabel = 'Your Current Location (Job Provider)',
  graduates = [],
  onRefreshProviderGps,
  onSelectGraduateProfile,
  heightClass = 'h-[460px]'
}) {
  const activeCenter = providerPosition || DEFAULT_COORDS;

  // Normalize graduate entries with coordinates & live distance from job provider
  const normalized = graduates
    .filter((g) => g.location?.coordinates?.length === 2)
    .map((g) => {
      const lat = g.location.coordinates[1];
      const lng = g.location.coordinates[0];
      const distanceKm = calculateDistanceKm(activeCenter[0], activeCenter[1], lat, lng);
      const etaMin = estimateEtaMinutes(distanceKm);
      return {
        ...g,
        coords: [lat, lng],
        distanceKm,
        etaMin
      };
    })
    .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));

  const [focusedId, setFocusedId] = useState(normalized[0]?._id || null);

  useEffect(() => {
    if (normalized.length > 0 && !normalized.some((n) => n._id === focusedId)) {
      setFocusedId(normalized[0]._id);
    }
  }, [normalized, focusedId]);

  const focusedGrad = normalized.find((n) => n._id === focusedId) || normalized[0] || null;

  return (
    <div className="space-y-4">
      {/* Yango / inDrive Live Radar Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/75 border border-slate-700/70 rounded-xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-blue-300 font-semibold">
            <span className="inline-block w-3 h-3 rounded-full bg-blue-500 border border-white" />
            {providerLabel}
          </span>
          <span className="flex items-center gap-1.5 text-emerald-300 font-semibold">
            <span className="inline-block w-3 h-3 rounded-full bg-emerald-500 border border-white" />
            Available Graduate (Active GPS)
          </span>
          {focusedGrad && focusedGrad.distanceKm !== null && (
            <span className="px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-200 font-bold">
              🚗 {focusedGrad.name}: {focusedGrad.distanceKm.toFixed(1)} km · ~{focusedGrad.etaMin} min away
            </span>
          )}
        </div>

        {onRefreshProviderGps && (
          <button
            type="button"
            onClick={onRefreshProviderGps}
            className="px-3 py-1.5 rounded-lg bg-blue-600/25 hover:bg-blue-600/40 text-blue-200 border border-blue-500/40 text-xs font-bold transition-all"
          >
            📍 Refresh My Current Location
          </button>
        )}
      </div>

      <div className="grid lg:grid-cols-12 gap-4">
        {/* Interactive Map */}
        <div className={`${normalized.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12'} ${heightClass} rounded-xl overflow-hidden border border-slate-700 relative z-0`}>
          <MapContainer center={activeCenter} zoom={12} style={{ height: '100%', width: '100%' }}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <FitBoundsHelper
              providerPosition={activeCenter}
              graduates={normalized}
              selectedId={focusedGrad?._id}
            />

            {/* Job Provider Current Location Pin + Radar Ring */}
            <Circle
              center={activeCenter}
              radius={450}
              pathOptions={{ color: '#3b82f6', fillColor: '#3b82f6', fillOpacity: 0.12, weight: 1 }}
            />
            <Marker position={activeCenter} icon={providerCurrentMarker}>
              <Popup>
                <div className="text-slate-900 space-y-1 min-w-[170px]">
                  <div className="font-bold text-sm text-blue-700">📍 {providerLabel}</div>
                  <div className="text-xs text-slate-600">
                    Lat: {activeCenter[0].toFixed(4)}, Lng: {activeCenter[1].toFixed(4)}
                  </div>
                </div>
              </Popup>
            </Marker>

            {/* Dashed Connection Line between Job Provider and Focused Graduate */}
            {focusedGrad && (
              <Polyline
                positions={[activeCenter, focusedGrad.coords]}
                pathOptions={{ color: '#06b6d4', weight: 3, dashArray: '8, 8', opacity: 0.9 }}
              />
            )}

            {/* Available Graduates Active Location Pins */}
            {normalized.map((g) => {
              const waUrl = cleanWhatsappUrl(
                g.whatsappNumber,
                `Hi ${g.name}, I see you are online near me (${g.distanceKm?.toFixed(1)} km away) on MotswanaMarket!`
              );
              return (
                <Marker
                  key={g._id}
                  position={g.coords}
                  icon={graduateLiveMarker}
                  eventHandlers={{
                    click: () => setFocusedId(g._id)
                  }}
                >
                  <Popup>
                    <div className="text-slate-900 space-y-1.5 min-w-[195px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm">{g.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                          {g.isLiveTracking ? 'LIVE GPS' : 'AVAILABLE'}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-blue-700">
                        {g.category} · {TALENT_TYPE_LABELS[g.talentType] || 'Graduate'}
                      </div>
                      {g.qualification && <div className="text-xs text-slate-700">{g.qualification}</div>}
                      {g.distanceKm !== null && (
                        <div className="text-xs font-bold text-emerald-700">
                          📍 {g.distanceKm.toFixed(1)} km away (~{g.etaMin} min)
                        </div>
                      )}
                      <div className="text-[11px] text-slate-500">
                        Updated: {formatTimeAgo(g.lastLocationUpdatedAt)}
                      </div>
                      <div className="text-xs font-bold text-slate-800">
                        {g.proposedBudget > 0 ? `Offer: P${g.proposedBudget}` : `Rate: ${formatRate(g.hourlyRate, g.rateType)}`}
                      </div>
                      <div className="flex gap-1.5 pt-1">
                        {onSelectGraduateProfile && (
                          <button
                            onClick={() => onSelectGraduateProfile(g.profileId || g._id)}
                            className="flex-1 bg-blue-600 text-white text-xs font-bold py-1.5 px-2 rounded"
                          >
                            View Profile
                          </button>
                        )}
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="bg-emerald-600 text-white text-xs font-bold py-1.5 px-2 rounded"
                          >
                            WhatsApp
                          </a>
                        )}
                      </div>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        </div>

        {/* Nearby / Active Graduates Drawer (inDrive / Yango card list) */}
        {normalized.length > 0 && (
          <div className="lg:col-span-4 space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
            <div className="text-xs uppercase tracking-wider text-slate-400 font-bold px-1">
              Closest Available Graduates ({normalized.length})
            </div>
            {normalized.map((g) => {
              const isSelected = focusedGrad?._id === g._id;
              return (
                <div
                  key={g._id}
                  onClick={() => setFocusedId(g._id)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-500/15 border-cyan-400/60 shadow-lg'
                      : 'bg-slate-900/70 border-slate-700/70 hover:border-slate-500'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-white text-sm truncate">{g.name}</span>
                        {g.isLiveTracking && (
                          <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" title="Live GPS active" />
                        )}
                      </div>
                      <div className="text-xs text-cyan-300 truncate">{g.qualification || g.category}</div>
                    </div>
                    <Badge color="emerald">
                      {g.proposedBudget > 0 ? `P${g.proposedBudget}` : formatRate(g.hourlyRate, g.rateType)}
                    </Badge>
                  </div>

                  <div className="flex justify-between items-center mt-2.5 text-xs">
                    <span className="text-emerald-300 font-semibold">
                      {g.distanceKm !== null ? `${g.distanceKm.toFixed(1)} km · ~${g.etaMin} min` : 'Location pinned'}
                    </span>
                    <span className="text-slate-400">{formatTimeAgo(g.lastLocationUpdatedAt)}</span>
                  </div>

                  {onSelectGraduateProfile && (
                    <div className="mt-2.5 flex gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectGraduateProfile(g.profileId || g._id);
                        }}
                        className="flex-1 py-1.5 rounded bg-blue-600/25 hover:bg-blue-600/40 text-blue-200 border border-blue-500/40 text-xs font-bold"
                      >
                        View Profile & Hire
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
