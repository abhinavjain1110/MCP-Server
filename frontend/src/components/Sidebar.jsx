import React from 'react';

export default function Sidebar({
  user,
  sessions,
  currentSessionId,
  onSelectSession,
  onNewSession,
  onLogout,
  onRenameSession,
  onDeleteSession,
}) {
  return (
    <aside className="w-72 bg-white border-r border-gray-100 text-gray-800 flex flex-col">
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-md bg-gray-50 border border-gray-100 flex items-center justify-center text-lg">
            {user?.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="leading-tight">
            <p className="text-xs text-gray-500">Signed in as</p>
            <p className="text-sm font-semibold text-gray-800">{user?.name || 'Guest'}</p>
          </div>
        </div>
        <button
          onClick={onNewSession}
          className="mt-4 w-full py-2 rounded-md bg-indigo-50 border border-indigo-100 text-indigo-700 font-medium hover:bg-indigo-100 transition-colors"
        >
          New chat
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar px-3 py-3 space-y-2 bg-white">
        <div className="flex items-center justify-between text-xs uppercase tracking-wider text-gray-500 px-2">
          <span>Chats</span>
          <span className="text-gray-400">{sessions?.length || 0}</span>
        </div>
        {sessions?.length === 0 && (
          <p className="text-sm text-gray-500 px-2 py-3 bg-gray-50 border border-gray-100 rounded-md">
            No chats yet. Start a new chat to save it.
          </p>
        )}
        {sessions
          ?.slice()
          .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))
          .map((session) => (
            <div
              key={session._id || session.id}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-md border ${
                currentSessionId === (session._id || session.id)
                  ? 'border-indigo-200 bg-indigo-50'
                  : 'border-transparent bg-white hover:border-gray-100'
              } transition-colors`}
            >
              <button onClick={() => onSelectSession(session._id || session.id)} className="text-left flex-1">
                <p className="text-sm font-medium text-gray-800 overflow-hidden text-ellipsis whitespace-nowrap">
                  {session.title || 'Untitled chat'}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  {new Date(session.updatedAt || session.createdAt || Date.now()).toLocaleString()}
                </p>
              </button>
              <div className="flex items-center gap-2 ml-3">
                <button
                  title="Rename"
                  onClick={() => {
                    const newTitle = prompt('Rename chat', session.title || '');
                    if (newTitle !== null && newTitle.trim() !== '' && newTitle !== session.title) {
                      onRenameSession && onRenameSession(session._id || session.id, newTitle.trim());
                    }
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✏️
                </button>
                <button
                  title="Delete"
                  onClick={() => {
                    if (confirm('Delete this chat? This action cannot be undone.')) {
                      onDeleteSession && onDeleteSession(session._id || session.id);
                    }
                  }}
                  className="text-red-400 hover:text-red-600"
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
      </div>

      <div className="p-3 border-t border-gray-100">
        <button
          onClick={onLogout}
          className="w-full py-2 rounded-md bg-white border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Log out
        </button>
      </div>
    </aside>
  );
}

