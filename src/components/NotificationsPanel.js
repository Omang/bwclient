import React from 'react';
import { GlassCard, Badge, Button } from './ui';
import { formatTimeAgo } from '../constants';

export default function NotificationsPanel({
  notifications = [],
  unreadCount = 0,
  onMarkRead,
  onMarkAllRead,
  onOpenEngagement
}) {
  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="text-3xl font-black text-white">In-App Notifications</h2>
          <p className="text-slate-400 text-sm">
            Real-time alerts for engagements, agreements, arrival updates, and daily feedback. SMS & Email notifications are queued/simulated (external delivery disabled for now).
          </p>
        </div>
        {unreadCount > 0 && (
          <Button onClick={onMarkAllRead} className="!py-2 !px-4 text-xs">
            ✓ Mark All Read ({unreadCount})
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <GlassCard className="text-center py-12 space-y-2">
          <div className="text-4xl">🔔</div>
          <h3 className="text-xl font-bold text-white">No Notifications Yet</h3>
          <p className="text-slate-400 text-sm">
            When someone engages you, updates an agreement, sends a message, or posts daily feedback, you'll see it here.
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <GlassCard
              key={n._id}
              className={`!p-4 border transition-all ${
                n.isRead ? 'border-slate-800 opacity-85' : 'border-cyan-500/50 bg-cyan-500/10'
              }`}
            >
              <div className="flex flex-wrap justify-between items-start gap-3">
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {!n.isRead && <Badge color="cyan">NEW</Badge>}
                    <span className="font-bold text-white text-sm">{n.title}</span>
                    <span className="text-xs text-slate-400">{formatTimeAgo(n.createdAt)}</span>
                  </div>
                  <p className="text-sm text-slate-300">{n.message}</p>
                  <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      In-App: Delivered
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                      SMS / Email: Simulated (Not active yet)
                    </span>
                  </div>
                </div>

                <div className="flex gap-2 shrink-0">
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(n._id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
                    >
                      Mark Read
                    </button>
                  )}
                  {n.engagementId && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!n.isRead) onMarkRead(n._id);
                        onOpenEngagement(n.engagementId);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-cyan-600/25 hover:bg-cyan-600/40 text-cyan-200 border border-cyan-500/40 text-xs font-bold"
                    >
                      Open Engagement →
                    </button>
                  )}
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
