import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Smartphone, Download } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const ANDROID_APP_URL = (
  import.meta.env.VITE_ANDROID_APP_URL ||
  'https://play.google.com/store/apps/details?id=com.rpcorbit.app'
).trim();

export const LoginPage: React.FC = () => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [installNotice, setInstallNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const { setSession } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { identifier, password });
      setSession(data.accessToken, data.user);
      navigate(data.user?.mustChangePassword ? '/set-password' : '/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid login credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-[#F8FAFC] relative overflow-hidden">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:w-[54%] relative bg-gradient-to-br from-rpc-blue via-rpc-navy to-[#07264D] items-center justify-center overflow-hidden">
        {/* Top-left dot grid */}
        <svg
          className="absolute top-8 left-8 w-24 h-20 text-white/30 pointer-events-none"
          viewBox="0 0 100 80"
          fill="currentColor"
          aria-hidden="true"
        >
          {[0, 1, 2, 3].map((row) =>
            [0, 1, 2, 3, 4].map((col) => (
              <circle key={`tl-${row}-${col}`} cx={10 + col * 20} cy={10 + row * 20} r="2.6" />
            )),
          )}
        </svg>

        {/* Bottom-left dot grid */}
        <svg
          className="absolute bottom-6 left-8 w-24 h-10 text-white/25 pointer-events-none"
          viewBox="0 0 100 40"
          fill="currentColor"
          aria-hidden="true"
        >
          {[0, 1].map((row) =>
            [0, 1, 2, 3, 4].map((col) => (
              <circle key={`bl-${row}-${col}`} cx={10 + col * 20} cy={10 + row * 20} r="2.6" />
            )),
          )}
        </svg>

        {/* Ambient soft glow */}
        <div
          className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-rpc-blue/30 blur-3xl pointer-events-none"
          aria-hidden="true"
        />

        {/* Brand Content */}
        <div className="relative z-10 flex flex-col items-center text-center px-10 pr-24">
            <div className="w-48 h-48 rounded-[2.25rem] bg-white shadow-[0_24px_50px_-12px_rgba(4,20,45,0.45)] flex items-center justify-center p-2.5 mb-7">
              <img
                src="/RPCLogo.jpg"
                alt="RPC Orbit Logo"
                className="w-full h-full object-contain rounded-2xl"
              />
            </div>
            <h1 className="text-4xl font-bold text-white tracking-tight">RPC Orbit</h1>
            <p className="text-sm text-blue-100/90 mt-2">
              R P Consultants & Services — Admin Panel
            </p>
          </div>

          {/* Layered Curved Divider */}
          <svg
            className="absolute top-0 right-[-1px] h-full w-40 xl:w-48 pointer-events-none"
            viewBox="0 0 160 800"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M40,0 C110,160 155,340 120,520 C95,645 45,730 10,800 L160,800 L160,0 Z"
              fill="#1E6FD9"
              fillOpacity="0.45"
            />
            <path
              d="M78,0 C142,165 162,350 128,530 C105,650 68,735 42,800 L160,800 L160,0 Z"
              fill="#F8FAFC"
            />
          </svg>
        </div>

        {/* Right Form Panel */}
        <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-10 bg-[#F8FAFC] min-w-0">
          {/* Mobile Brand Header */}
          <div className="flex lg:hidden flex-col items-center mb-5 text-center">
              <div className="w-20 h-20 sm:w-28 sm:h-28 rounded-2xl bg-white shadow-md flex items-center justify-center p-1.5 mb-3 border border-slate-100">
                <img
                  src="/RPCLogo.jpg"
                  alt="RPC Orbit Logo"
                  className="w-full h-full object-contain rounded-xl"
                />
              </div>
              <h1 className="text-2xl font-bold text-rpc-navy">RPC Orbit</h1>
              <p className="text-xs text-slate-500 mt-1">
                R P Consultants & Services — Admin Panel
              </p>
            </div>

            {/* Login Card */}
            <div className="w-full max-w-md bg-white rounded-2xl sm:rounded-3xl shadow-[0_20px_50px_-15px_rgba(11,59,117,0.12)] border border-slate-100 p-6 sm:p-10">
              <div className="mb-6 sm:mb-7">
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Welcome back</h2>
                <p className="text-sm text-slate-500 mt-1.5">Sign in to continue</p>
              </div>

              {error && (
                <div className="mb-5 p-3 rounded-xl bg-red-50 text-red-700 text-sm border border-red-200">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Login Email or Employee ID
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. surekha.kotagi@rpc.com or EMP-004"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      className="w-full pl-11 pr-4 py-3 rounded-full border border-slate-200 bg-slate-50/50 text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-rpc-blue focus:ring-2 focus:ring-rpc-blue/20 focus:outline-none text-base sm:text-sm transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-11 pr-11 py-3 rounded-full border border-slate-200 bg-slate-50/50 text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-rpc-blue focus:ring-2 focus:ring-rpc-blue/20 focus:outline-none text-base sm:text-sm transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rpc-navy transition"
                    >
                      {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 py-3.5 px-6 bg-rpc-navy hover:bg-rpc-blue text-white font-semibold rounded-full shadow-[0_12px_24px_-6px_rgba(11,59,117,0.45)] transition flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <span>{loading ? 'Signing in...' : 'Sign In'}</span>
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>

              <div className="mt-6 pt-6 border-t border-slate-100">
                {ANDROID_APP_URL ? (
                  <a
                    href={ANDROID_APP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 px-6 rounded-full border border-slate-200 bg-slate-50/70 hover:bg-rpc-light hover:border-rpc-blue/40 text-rpc-navy font-semibold text-sm transition flex items-center justify-center gap-2.5"
                  >
                    <Smartphone className="w-4 h-4 text-rpc-blue" />
                    <span>Install Android App</span>
                    <Download className="w-4 h-4 text-slate-400" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setInstallNotice(
                        'Android closed testing link is not configured yet.',
                      )
                    }
                    className="w-full py-3 px-6 rounded-full border border-slate-200 bg-slate-50/70 hover:bg-rpc-light hover:border-rpc-blue/40 text-rpc-navy font-semibold text-sm transition flex items-center justify-center gap-2.5"
                  >
                    <Smartphone className="w-4 h-4 text-rpc-blue" />
                    <span>Install Android App</span>
                    <Download className="w-4 h-4 text-slate-400" />
                  </button>
                )}
                {installNotice && (
                  <p className="mt-2.5 text-center text-xs text-slate-500">
                    {installNotice}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
        );
};
