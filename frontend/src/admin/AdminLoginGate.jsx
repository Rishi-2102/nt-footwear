import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, KeyRound, Lock, LogOut, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';

export default function AdminLoginGate() {
  const { user, isAuthenticated, isAdmin, login, logout } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const signedIn = await login({ identifier, password });
      if (!signedIn?.is_staff && signedIn?.role !== 'owner') {
        setError('This account does not have Owner / Staff permissions for the Admin Portal.');
      }
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoOwnerLogin = async () => {
    setIdentifier('naveen@ntfootwear.in');
    setPassword('Admin@123');
    setError('');
    setSubmitting(true);
    try {
      await login({ identifier: 'naveen@ntfootwear.in', password: 'Admin@123' });
    } catch (err) {
      setError(err.message || 'Demo login failed. Ensure backend server & seed data are running.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#11101D] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Subtle purple/gold ambient glows */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-[#6D28D9]/25 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-[#FACC15]/15 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        <div className="flex flex-col items-center mb-6">
          <BrandLogo variant="dark" className="mb-2" />
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-[#FACC15] text-[#11101D] text-[11px] font-extrabold tracking-widest uppercase">
            <ShieldCheck className="w-3.5 h-3.5" />
            Management Portal
          </span>
        </div>

        <div className="bg-[#161426] border border-white/10 rounded-2xl shadow-2xl p-6 sm:p-8 text-white">
          {isAuthenticated && !isAdmin ? (
            <div className="text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold font-display">Staff Access Required</h2>
              <p className="text-sm text-slate-300">
                You are currently signed in as <span className="font-semibold text-white">{user?.email}</span>, which is a
                customer account. Sign out or use the Owner Demo Login below.
              </p>
              <div className="flex flex-col gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleDemoOwnerLogin}
                  disabled={submitting}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#FACC15] hover:bg-[#eab308] text-[#11101D] font-bold text-sm flex items-center justify-center gap-2 transition"
                >
                  <Sparkles className="w-4 h-4" />
                  {submitting ? 'Signing in...' : 'Demo Owner Sign In (Naveen Kumar)'}
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out Current Account
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h1 className="text-2xl font-bold font-display text-white">Owner Sign In</h1>
                <p className="text-sm text-slate-400 mt-1">
                  Sign in with your NT Footwear staff credentials to manage inventory, orders & analytics.
                </p>
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-400/30 text-red-200 text-xs sm:text-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Staff Email or Phone
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="naveen@ntfootwear.in"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#221F35] border border-white/10 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#221F35] border border-white/10 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
                >
                  <KeyRound className="w-4 h-4" />
                  {submitting ? 'Verifying...' : 'Sign In to Admin Portal'}
                </button>
              </form>

              <div className="mt-5 pt-5 border-t border-white/10 space-y-3">
                <button
                  type="button"
                  onClick={handleDemoOwnerLogin}
                  disabled={submitting}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#FACC15] hover:bg-[#eab308] text-[#11101D] font-bold text-sm flex items-center justify-center gap-2 transition shadow-lg shadow-[#FACC15]/10"
                >
                  <Sparkles className="w-4 h-4" />
                  Demo Owner Sign In (naveen@ntfootwear.in)
                </button>
                <p className="text-[11px] text-slate-400 text-center">
                  Demo credentials: <span className="text-slate-200 font-mono">naveen@ntfootwear.in</span> /{' '}
                  <span className="text-slate-200 font-mono">Admin@123</span>
                </p>
              </div>
            </>
          )}
        </div>

        <div className="mt-5 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-[#FACC15] transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to NT Footwear Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
