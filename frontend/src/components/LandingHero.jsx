import React from 'react';

export default function LandingHero({ onGetStarted, onLogin }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0B1224] via-[#0F172A] to-[#0B1224] text-white flex flex-col">
      <header className="flex items-center justify-between px-8 py-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center shadow-lg shadow-blue-900/40">
            <span className="text-2xl">🪄</span>
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">DevInsight</h1>
            <p className="text-sm text-slate-300">Classy AI code companion</p>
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
            className="px-5 py-2.5 rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 text-white font-semibold shadow-[0_10px_40px_-12px_rgba(59,130,246,0.6)] hover:shadow-[0_15px_45px_-12px_rgba(79,70,229,0.7)] transition-all"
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
              className="px-5 py-3 rounded-xl bg-white text-slate-900 font-semibold hover:-translate-y-0.5 transition-all shadow-lg shadow-blue-900/30"
            >
              Launch app
            </button>
            <button
              onClick={onLogin}
              className="text-slate-200 hover:text-white font-medium underline underline-offset-4"
            >
              I already have an account
            </button>
          </div>
        </div>

        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/20 via-indigo-500/10 to-transparent blur-3xl"></div>
          <div className="relative rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl shadow-2xl shadow-blue-900/40 overflow-hidden">
            <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-emerald-400"></span>
                <p className="text-sm text-slate-200">Live assistant</p>
              </div>
              <span className="text-xs text-slate-300">Classy dark UI</span>
            </div>
            <div className="p-6 space-y-4 text-sm leading-relaxed text-slate-100">
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 shadow-inner shadow-blue-900/20">
                <p className="font-semibold text-indigo-100">You</p>
                <p className="text-slate-200 mt-2">Analyze the code in backend/index.js</p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 shadow-inner shadow-blue-900/20">
                <p className="font-semibold text-blue-100">DevInsight</p>
                <p className="text-slate-200 mt-2">
                  Found 6 functions and healthy maintainability. Average complexity is low; consider
                  extracting auth to a dedicated module for clarity.
                </p>
              </div>
              <div className="bg-gradient-to-r from-blue-600/60 to-indigo-600/60 border border-blue-400/40 rounded-2xl p-4 shadow-inner shadow-indigo-900/30">
                <p className="font-semibold text-white">Classy features</p>
                <ul className="mt-2 space-y-1 text-slate-100">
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

