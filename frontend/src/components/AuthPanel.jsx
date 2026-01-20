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
    <div className="min-h-screen bg-black text-white flex items-center justify-center px-4">
      <div className="w-full max-w-xl bg-black border border-gray-800 rounded-3xl shadow p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-sm text-slate-300 uppercase tracking-[0.08em]">Welcome</p>
            <h2 className="text-3xl font-bold text-white">Sign {isSignup ? 'up' : 'in'} to DevInsight</h2>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-gray-900 border border-gray-800 flex items-center justify-center">
            <span className="text-xl">✨</span>
          </div>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          {isSignup && (
            <div>
              <label className="block text-sm text-gray-300 mb-2">Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                required={isSignup}
                className="w-full px-4 py-3 rounded-xl bg-black border border-gray-800 text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-600"
                placeholder="Ada Lovelace"
              />
            </div>
          )}

          <div>
            <label className="block text-sm text-gray-300 mb-2">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              required
              className="w-full px-4 py-3 rounded-xl bg-black border border-gray-800 text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-600"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-2">Password</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
              required
              minLength={6}
              className="w-full px-4 py-3 rounded-xl bg-black border border-gray-800 text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-600"
              placeholder="••••••••"
            />
          </div>

          {(errorMessage || error) && (
            <p className="text-sm text-rose-300 bg-black border border-rose-500/30 rounded-xl px-3 py-2">
              {errorMessage || error}
            </p>
          )}

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-gray-900 border border-gray-800 font-semibold text-white transition-all"
          >
            {isSignup ? 'Create account' : 'Log in'}
          </button>
        </form>

        <div className="flex items-center justify-between mt-6 text-sm text-gray-300">
          <span>{isSignup ? 'Already have an account?' : "Don't have an account?"}</span>
          <button onClick={handleSwitch} className="text-gray-300 hover:text-white font-semibold">
            {isSignup ? 'Log in' : 'Sign up'}
          </button>
        </div>
      </div>
    </div>
  );
}

