import React from 'react';

export default function Sidebar({
  user,
  sessions,
  currentSessionId,
  onSelectSession,
  onNewSession,
  onLogout
}) {
  return (
    <aside className="w-72 bg-[#0C1424] border-r border-white/5 text-white flex flex-col">
      <div className="p-5 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-lg">
            {user?.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="leading-tight">
            <p className="text-sm text-slate-300">Signed in as</p>
            <p className="text-base font-semibold text-white">{user?.name || 'Guest'}</p>
          </div>
        </div>
        <button
          onClick={onNewSession}
          className="mt-5 w-full py-3 rounded-xl bg-gradient-to-r from-blue-600/80 to-indigo-600/80 hover:from-blue-600 hover:to-indigo-600 font-semibold shadow-[0_15px_40px_-20px_rgba(59,130,246,0.8)] transition-all"
        >
          + New chat
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar px-4 py-3 space-y-2">
        <div className="flex items-center justify-between text-xs uppercase tracking-[0.12em] text-slate-400 px-2">
          <span>History</span>
          <span className="text-slate-500">{sessions?.length || 0}</span>
        </div>
        {sessions?.length === 0 && (
          <p className="text-sm text-slate-400 px-2 py-3 bg-white/5 border border-white/5 rounded-xl">
            No history yet. Start a new chat to save it.
          </p>
        )}
        {sessions
          ?.slice()
          .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))
          .map((session) => (
            <button
              key={session._id || session.id}
              onClick={() => onSelectSession(session._id || session.id)}
              className={`w-full text-left px-3 py-3 rounded-xl border ${
                currentSessionId === (session._id || session.id)
                  ? 'border-blue-500/60 bg-blue-500/10'
                  : 'border-white/5 bg-white/5 hover:border-white/15'
              } transition-colors`}
            >
              <p className="text-sm font-semibold text-white overflow-hidden text-ellipsis whitespace-nowrap">
                {session.title || 'Untitled chat'}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {new Date(session.updatedAt || session.createdAt || Date.now()).toLocaleString()}
              </p>
            </button>
          ))}
      </div>

      <div className="p-4 border-t border-white/5">
        <button
          onClick={onLogout}
          className="w-full py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm font-semibold text-slate-200 hover:bg-white/10 transition-colors"
        >
          Log out
        </button>
      </div>
    </aside>
  );
}

