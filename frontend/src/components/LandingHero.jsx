import React from 'react';

export default function LandingHero({ onGetStarted, onLogin }) {
  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <header className="flex items-center justify-between px-8 py-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gray-900 border border-gray-800 flex items-center justify-center">
            <span className="text-2xl">🪄</span>
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">DevInsight</h1>
            <p className="text-sm text-gray-400">Classy AI code companion</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={onLogin}
            className="px-4 py-2 text-sm font-semibold text-slate-100 hover:text-white transition-colors"
          >
            Log in
          </button>
          <button
            onClick={onGetStarted}
            className="px-5 py-2.5 rounded-full bg-gray-900 border border-gray-800 text-white font-semibold transition-all"
          >
            Get started
          </button>
        </div>
      </header>

      <main className="flex-1 grid lg:grid-cols-2 gap-10 px-8 lg:px-16 pb-14">
        <div className="flex flex-col justify-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 w-fit text-xs uppercase tracking-[0.08em] text-slate-200">
            Classy dark experience
          </div>
          <h2 className="text-4xl lg:text-5xl font-extrabold leading-tight text-white">
            Ship better code with an elegant, focus-first workspace.
          </h2>
          <p className="text-lg text-slate-300 max-w-xl">
            Analyze, explain, refactor, and debug with a refined chat experience.
            Your conversations, history, and context stay in sync across devices.
          </p>
          <div className="flex flex-wrap gap-3">
            <span className="px-4 py-2 rounded-full bg-white/5 border border-white/10 text-sm text-slate-200">
              Dark-first design
            </span>
            <span className="px-4 py-2 rounded-full bg-white/5 border border-white/10 text-sm text-slate-200">
              Secure login & history
            </span>
            <span className="px-4 py-2 rounded-full bg-white/5 border border-white/10 text-sm text-slate-200">
              Mongo-backed sessions
            </span>
          </div>
          <div className="flex items-center gap-4 pt-2">
            <button
              onClick={onGetStarted}
              className="px-5 py-3 rounded-xl bg-gray-900 border border-gray-800 text-white font-semibold transition-all"
            >
              Launch app
            </button>
            <button
              onClick={onLogin}
              className="text-gray-300 hover:text-white font-medium underline underline-offset-4"
            >
              I already have an account
            </button>
          </div>
        </div>

        <div className="relative">
          <div className="relative rounded-3xl border border-gray-800 bg-black overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-emerald-400"></span>
                <p className="text-sm text-gray-300">Live assistant</p>
              </div>
              <span className="text-xs text-gray-400">Classy dark UI</span>
            </div>
            <div className="p-6 space-y-4 text-sm leading-relaxed text-gray-200">
              <div className="bg-black border border-gray-800 rounded-2xl p-4">
                <p className="font-semibold text-white">You</p>
                <p className="text-gray-300 mt-2">Analyze the code in backend/index.js</p>
              </div>
              <div className="bg-black border border-gray-800 rounded-2xl p-4">
                <p className="font-semibold text-white">DevInsight</p>
                <p className="text-gray-300 mt-2">
                  Found 6 functions and healthy maintainability. Average complexity is low; consider
                  extracting auth to a dedicated module for clarity.
                </p>
              </div>
              <div className="bg-black border border-gray-800 rounded-2xl p-4">
                <p className="font-semibold text-white">Classy features</p>
                <ul className="mt-2 space-y-1 text-gray-300">
                  <li>• Secure login & synced chat history</li>
                  <li>• New chat on every open</li>
                  <li>• Elegant dark, glassy surfaces</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

