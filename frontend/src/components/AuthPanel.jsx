import React, { useState } from 'react';

export default function AuthPanel({ mode = 'login', onSubmit, onSwitchMode, errorMessage }) {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');

  const isSignup = mode === 'signup';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await onSubmit(form);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.message ||
          'Something went wrong. Please try again.'
      );
    }
  };

  const handleSwitch = () => {
    onSwitchMode?.(isSignup ? 'login' : 'signup');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0B1224] via-[#0F172A] to-[#0B1224] text-white flex items-center justify-center px-4">
      <div className="w-full max-w-xl bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl shadow-[0_25px_80px_-30px_rgba(0,0,0,0.8)] p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-sm text-slate-300 uppercase tracking-[0.08em]">Welcome</p>
            <h2 className="text-3xl font-bold text-white">Sign {isSignup ? 'up' : 'in'} to DevInsight</h2>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center shadow-inner shadow-blue-900/30">
            <span className="text-xl">✨</span>
          </div>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          {isSignup && (
            <div>
              <label className="block text-sm text-slate-200 mb-2">Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                required={isSignup}
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/60"
                placeholder="Ada Lovelace"
              />
            </div>
          )}

          <div>
            <label className="block text-sm text-slate-200 mb-2">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              required
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/60"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="block text-sm text-slate-200 mb-2">Password</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
              required
              minLength={6}
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/60"
              placeholder="••••••••"
            />
          </div>

          {(errorMessage || error) && (
            <p className="text-sm text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
              {errorMessage || error}
            </p>
          )}

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 font-semibold text-white shadow-[0_15px_50px_-20px_rgba(79,70,229,0.9)] hover:shadow-[0_18px_55px_-20px_rgba(59,130,246,0.9)] transition-all"
          >
            {isSignup ? 'Create account' : 'Log in'}
          </button>
        </form>

        <div className="flex items-center justify-between mt-6 text-sm text-slate-300">
          <span>{isSignup ? 'Already have an account?' : "Don't have an account?"}</span>
          <button onClick={handleSwitch} className="text-blue-200 hover:text-white font-semibold">
            {isSignup ? 'Log in' : 'Sign up'}
          </button>
        </div>
      </div>
    </div>
  );
}

