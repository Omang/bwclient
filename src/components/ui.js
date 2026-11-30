import React from 'react';

export const GlassCard = ({ children, className = '', onClick }) => (
  <div
    onClick={onClick}
    className={`bg-slate-800/45 backdrop-blur-xl border border-slate-700/50 rounded-2xl shadow-2xl p-6 md:p-7 ${className}`}
  >
    {children}
  </div>
);

export const Input = ({ className = '', ...props }) => (
  <input
    className={`w-full bg-slate-900/60 border border-slate-700 text-white placeholder-slate-400 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all ${className}`}
    {...props}
  />
);

export const Select = ({ className = '', children, ...props }) => (
  <select
    className={`w-full bg-slate-900/60 border border-slate-700 text-white rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all ${className}`}
    {...props}
  >
    {children}
  </select>
);

export const Textarea = ({ className = '', ...props }) => (
  <textarea
    className={`w-full bg-slate-900/60 border border-slate-700 text-white placeholder-slate-400 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all ${className}`}
    {...props}
  />
);

export const Button = ({ children, primary, variant, className = '', ...props }) => {
  let styleClass = 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700';
  if (primary || variant === 'primary') {
    styleClass =
      'bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white shadow-[0_0_15px_rgba(59,130,246,0.4)] border border-transparent';
  } else if (variant === 'emerald') {
    styleClass =
      'bg-emerald-600/90 hover:bg-emerald-500 text-white border border-emerald-400/40';
  }
  return (
    <button
      className={`px-5 py-2.5 rounded-lg font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${styleClass} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

export const Badge = ({ children, color = 'blue', className = '' }) => {
  const colors = {
    blue: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    cyan: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    amber: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    purple: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    rose: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    slate: 'bg-slate-700/60 text-slate-300 border-slate-600/60'
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full border ${colors[color] || colors.blue} ${className}`}>
      {children}
    </span>
  );
};

export const calculateAvgRating = (recommendations = []) => {
  if (!recommendations || recommendations.length === 0) return 'New';
  const total = recommendations.reduce((acc, curr) => acc + curr.rating, 0);
  return (total / recommendations.length).toFixed(1);
};

export const formatRate = (rate, rateType) => {
  if (!rate || rate <= 0 || rateType === 'negotiable') return 'Negotiable';
  const suffix = rateType === 'hourly' ? '/hr' : rateType === 'daily' ? '/day' : ' fixed';
  return `P${rate}${suffix}`;
};

export const cleanWhatsappUrl = (num, prefillText = '') => {
  if (!num) return null;
  const digits = String(num).replace(/[^\d]/g, '');
  if (!digits) return null;
  const query = prefillText ? `?text=${encodeURIComponent(prefillText)}` : '';
  return `https://wa.me/${digits}${query}`;
};
