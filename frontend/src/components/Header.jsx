import React from 'react';

export default function Header({ onNewChat, user, onToggleTheme, theme = 'light' }) {
  return (
    <header className={`border-b ${theme === 'dark' ? 'bg-gray-900 text-white border-gray-800' : 'bg-white text-gray-900 border-gray-200'}`}>
      <div className="px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className={`w-10 h-10 ${theme === 'dark' ? 'bg-indigo-900' : 'bg-indigo-50'} rounded-lg flex items-center justify-center`}>
            <span className="text-xl">💎</span>
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">DevInsight</h1>
            <p className="text-xs text-gray-500">Code analysis workspace</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-green-50 border border-green-100">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span className="text-xs text-gray-600">MCP Live</span>
          </div>
          <button
            onClick={onNewChat}
            className="px-3 py-1.5 rounded-md bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors"
          >
            New chat
          </button>
          <button
            onClick={onToggleTheme}
            title="Toggle theme"
            className="px-3 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-sm"
          >
            {theme === 'dark' ? '🌞' : '🌙'}
          </button>
          <div className="w-9 h-9 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-sm font-medium text-gray-700 dark:text-gray-100">
            {user?.name?.[0]?.toUpperCase() || 'U'}
          </div>
        </div>
      </div>
    </header>
  );
}


