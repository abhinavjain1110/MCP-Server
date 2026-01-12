import React from 'react';

export default function Header({ onNewChat, user }) {
  return (
    <header className="bg-gradient-to-r from-[#0B1224] via-[#0F172A] to-[#0B1224] text-white border-b border-white/5 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(59,130,246,0.15),transparent_35%),radial-gradient(circle_at_80%_0%,rgba(147,51,234,0.12),transparent_30%)]"></div>
      <div className="absolute inset-0 opacity-30">
        <svg width="80" height="80" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <g fill="none" stroke="#ffffff" strokeOpacity="0.05">
            <path d="M0 .5H80M0 20.5H80M0 40.5H80M0 60.5H80M0 80.5H80" />
            <path d="M.5 0v80M20.5 0v80M40.5 0v80M60.5 0v80M80.5 0v80" />
          </g>
        </svg>
      </div>
      <div className="px-6 py-4 relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-white/10 border border-white/10 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-900/30">
            <span className="text-2xl">💎</span>
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">DevInsight</h1>
            <p className="text-sm text-slate-300">Classy dark workspace for code</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-xs text-slate-200">MCP Live</span>
          </div>
          <button
            onClick={onNewChat}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-sm font-semibold shadow-[0_10px_40px_-20px_rgba(59,130,246,0.8)] hover:-translate-y-0.5 transition-all"
          >
            + New chat
          </button>
          <div className="w-10 h-10 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-sm font-semibold">
            {user?.name?.[0]?.toUpperCase() || 'U'}
          </div>
        </div>
      </div>
    </header>
  );
}


