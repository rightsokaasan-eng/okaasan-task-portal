import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  Shield,
  User,
  UserPlus,
  Lock,
  LogIn,
  AlertCircle,
  Clock,
  Flame,
  Globe,
  Sparkles,
  ArrowRight,
  Zap,
  KeyRound,
  Eye,
  EyeOff
} from 'lucide-react';

export default function LandingPage({ onLoginSuccess }) {
  // Mode: 'admin' | 'employee' | 'signup'
  // Exactly ONE place for Login & Registration on the whole page!
  const [mode, setMode] = useState('employee');
  const [authOpen, setAuthOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() => window.innerWidth >= 1024);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    confirmPassword: '',
    name: '',
    role: 'employee',
    department: 'tender',
    recoveryAnswer: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'signup') {
        if (!formData.username.trim() || !formData.password || !formData.name.trim()) {
          setError('Please fill in all required fields.');
          setLoading(false);
          return;
        }

        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: formData.username,
            password: formData.password,
            name: formData.name,
            role: formData.role,
            department: formData.department
          })
        });

        const data = await res.json();
        if (res.ok) {
          onLoginSuccess(data.user);
        } else {
          setError(data.error || 'Registration failed');
        }
      } else if (mode === 'forgot') {
        if (!formData.username.trim() || !formData.recoveryAnswer.trim() || !formData.password) {
          setError('Please fill in all required fields.');
          setLoading(false);
          return;
        }
        if (formData.password !== formData.confirmPassword) {
          setError('New passwords do not match.');
          setLoading(false);
          return;
        }

        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: formData.username,
            recoveryAnswer: formData.recoveryAnswer,
            newPassword: formData.password
          })
        });

        const data = await res.json();
        if (res.ok) {
          onLoginSuccess(data.user);
        } else {
          setError(data.error || 'Password reset failed');
        }
      } else {
        // Mode is 'admin' or 'employee'
        if (!formData.username.trim() || !formData.password) {
          setError('Please enter both username and password.');
          setLoading(false);
          return;
        }

        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: formData.username,
            password: formData.password,
            expectedRole: mode
          })
        });

        const data = await res.json();
        if (res.ok) {
          onLoginSuccess(data.user);
        } else {
          setError(data.error || 'Login failed');
        }
      }
    } catch (err) {
      console.error('Auth error:', err);
      setError('Network error occurred. Please check server.');
    } finally {
      setLoading(false);
    }
  };

  const isAdminMode = mode === 'admin';
  const isEmployeeMode = mode === 'employee';
  const isSignUp = mode === 'signup';
  const isForgot = mode === 'forgot';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white relative overflow-hidden">
      {/* Background Animated Gradient Blobs */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl pointer-events-none animate-pulse" />
      <div className="absolute top-1/3 right-10 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 left-10 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />

      {/* Top Navbar - Clean, NO duplicate login buttons! */}
      <nav className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between">
          {/* Brand Logo */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="h-9 sm:h-11 px-2 py-1 bg-white rounded-xl border border-slate-700/60 shadow-md flex items-center justify-center shrink-0">
              <img src="/okaasan-logo.jpg" alt="OKAASAN" className="h-6 sm:h-8 w-auto object-contain" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg sm:text-xl font-black tracking-tight text-white whitespace-nowrap">
                  OKAASAN
                </span>
                <span className="hidden md:inline-flex text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 whitespace-nowrap">
                  Task Portal
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-400 leading-snug max-w-[150px] sm:max-w-none">
                Project Portal & Role-Based Task Management
              </p>
            </div>
          </div>

          {/* Right: System Status + Login / Sign Up Buttons */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-400 bg-slate-900/80 px-3 py-1.5 rounded-full border border-slate-800">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-medium text-slate-300">System Online</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
                setAuthOpen(true);
              }}
              className="px-6 sm:px-8 py-2 rounded-xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-lg shadow-indigo-900/40 transition-all cursor-pointer whitespace-nowrap"
            >
              Sign Up
            </button>
          </div>
        </div>
      </nav>

      {/* Main Hero & Unified Authentication Section */}
      <section className="relative pt-6 pb-8 lg:pt-10 lg:pb-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex-1 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Headline and Feature Highlights */}
          <div className="lg:col-span-6 max-w-3xl mx-auto lg:mx-0 space-y-4 text-center lg:text-left">
            {/* Top Pill */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/90 border border-indigo-500/30 text-indigo-300 text-xs font-semibold shadow-inner">
              <Sparkles className="h-4 w-4 text-amber-400 animate-spin" style={{ animationDuration: '6s' }} />
              <span>Smart Role Separation & Intelligent Deadlines</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-5xl font-black tracking-tight text-white leading-[1.15]">
              Project Tasks with{' '}
              <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-400 bg-clip-text text-transparent">
                Role-Based Access
              </span>{' '}
              & Auto Reminders.
            </h1>

            {/* Sub-headline */}
            <p className="text-sm sm:text-base text-slate-400 max-w-xl mx-auto lg:mx-0 leading-relaxed">
              Empower employees to add tasks with deletion safety, while admins retain full control. Automatic <strong>2-day</strong> and <strong>1-day</strong> reminder popups ensure zero deadlines are missed.
            </p>

            {/* Highlight Badges */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 text-xs">
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-300">
                <Clock className="h-4 w-4 text-amber-400" />
                <span>2-Day & 1-Day Alerts</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-300">
                <Shield className="h-4 w-4 text-purple-400" />
                <span>Admin Full Control</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-300">
                <User className="h-4 w-4 text-blue-400" />
                <span>Employee Add-Only</span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800/80 text-xs text-slate-400">
              <p className="text-slate-300">
                Create your own Admin or Employee account with Sign Up. Username and password are chosen by you, and you can change them after login.
              </p>
            </div>
          </div>

          {/* Auth Card - inline on desktop (lg+), modal on mobile/tablet */}
          {(isDesktop || authOpen) && (
            <div className={isDesktop ? 'relative lg:col-span-6' : 'fixed inset-0 z-50 flex items-center justify-center p-4'}>
              {!isDesktop && (
                <div
                  className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
                  onClick={() => setAuthOpen(false)}
                />
              )}
              <div className={isDesktop ? 'relative' : 'relative w-full max-w-lg'}>
            {/* Glowing Backdrop */}
            <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 rounded-3xl blur-xl opacity-30 animate-pulse" />

            <div className="relative rounded-3xl bg-slate-900/95 border border-slate-800 shadow-2xl backdrop-blur-xl overflow-hidden transition-all max-h-[85vh] overflow-y-auto">
              {/* Card Header with Single Unified Tabs */}
              <div className="p-6 pb-4 border-b border-slate-800">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`p-2 rounded-xl ${
                        isAdminMode
                          ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                          : isEmployeeMode
                          ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                          : isForgot
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      {isAdminMode && <Shield className="h-5 w-5" />}
                      {isEmployeeMode && <User className="h-5 w-5" />}
                      {isSignUp && <UserPlus className="h-5 w-5" />}
                      {isForgot && <KeyRound className="h-5 w-5" />}
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-white">
                        {isAdminMode && 'Admin Sign In'}
                        {isEmployeeMode && 'Employee Sign In'}
                        {isSignUp && 'New Account Registration'}
                        {isForgot && 'Reset Forgotten Password'}
                      </h2>
                      <p className="text-xs text-slate-400">
                        {isAdminMode && 'Admin Portal • Add & Delete tasks'}
                        {isEmployeeMode && 'Employee Portal • Add & Update tasks'}
                        {isSignUp && 'Sign up as Employee'}
                        {isForgot && 'Verify with your full name to set a new password'}
                      </p>
                    </div>
                  </div>
                  {!isDesktop && (
                    <button
                      type="button"
                      onClick={() => setAuthOpen(false)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                      title="Close"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                    </button>
                  )}
                </div>

                {/* THE ONLY PLACE: 3 Clear Tabs for Admin, Employee & Sign Up */}
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('employee');
                      setError('');
                    }}
                    className={`py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      isEmployeeMode
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <User className="h-3.5 w-3.5" />
                    <span>Employee</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMode('admin');
                      setError('');
                    }}
                    className={`py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      isAdminMode
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Shield className="h-3.5 w-3.5" />
                    <span>Admin</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setError('');
                    }}
                    className={`py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      isSignUp
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>Sign Up</span>
                  </button>
                </div>
              </div>

              {/* Form Body */}
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {error && (
                  <div className="p-3 bg-rose-950/60 border border-rose-800/80 rounded-xl text-xs text-rose-300 flex items-start gap-2 animate-in fade-in">
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Registration Extra Fields: Name & Role */}
                {isSignUp && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                        Full Name <span className="text-rose-400">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Rahul Sharma"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                        Select Role <span className="text-rose-400">*</span>
                      </label>
                      <div className="grid grid-cols-1 gap-2">
                        <div className="py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 bg-blue-900/40 border-blue-500 text-blue-300 ring-1 ring-blue-500">
                          <User className="h-3.5 w-3.5" />
                          <span>Employee</span>
                        </div>
                        <p className="text-[10px] text-slate-500 text-center">Admin accounts are created by admin only</p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                        Department <span className="text-rose-400">*</span>
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, department: 'tender' })}
                          className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                            formData.department === 'tender'
                              ? 'bg-indigo-600 border-indigo-500 text-white shadow-sm'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                          }`}
                        >
                          Tender
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, department: 'sales' })}
                          className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                            formData.department === 'sales'
                              ? 'bg-violet-600 border-violet-500 text-white shadow-sm'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                          }`}
                        >
                          Sales
                        </button>
                      </div>
                      <p className="mt-1.5 text-[10px] text-slate-500 text-center">
                        Dashboard will show only your department's section.
                      </p>
                    </div>
                  </>
                )}

                {/* Forgot Password: Full Name Verification Field */}
                {isForgot && (
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Full Name <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Name used at sign up"
                      value={formData.recoveryAnswer}
                      onChange={(e) => setFormData({ ...formData, recoveryAnswer: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                      required
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      Enter the full name you used during sign up to verify it's you.
                    </p>
                  </div>
                )}

                {/* Username */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Username <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <User className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Choose a username"
                      value={formData.username}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      required
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    {isForgot ? 'New Password' : 'Password'} <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder={isForgot ? 'Enter new password' : 'Enter password'}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full pl-9 pr-9 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Forgot Password: Confirm New Password */}
                {isForgot && (
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Confirm New Password <span className="text-rose-400">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        placeholder="Re-enter new password"
                        value={formData.confirmPassword}
                        onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                        className="w-full pl-9 pr-9 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
                        tabIndex={-1}
                      >
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {/* Submit Action */}
                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full py-2.5 px-4 rounded-xl text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 ${
                    isAdminMode
                      ? 'bg-purple-600 hover:bg-purple-500 shadow-purple-900/30'
                      : isEmployeeMode
                      ? 'bg-blue-600 hover:bg-blue-500 shadow-blue-900/30'
                      : isForgot
                      ? 'bg-amber-600 hover:bg-amber-500 shadow-amber-900/30'
                      : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/30'
                  } ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
                >
                  {loading ? (
                    <span className="inline-block animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                  ) : (
                    <>
                      {isSignUp ? <UserPlus className="h-4 w-4" /> : isForgot ? <KeyRound className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
                      <span>
                        {isSignUp
                          ? 'Register & Open Dashboard'
                          : isForgot
                          ? 'Reset Password & Sign In'
                          : isAdminMode
                          ? 'Sign In to Admin Panel'
                          : 'Sign In to Employee Panel'}
                      </span>
                      <ArrowRight className="h-4 w-4 ml-1" />
                    </>
                  )}
                </button>

                {/* Bottom Toggle Note */}
                <div className="text-center pt-2">
                  {isSignUp ? (
                    <p className="text-xs text-slate-400">
                      Already registered?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setMode('employee');
                          setError('');
                        }}
                        className="font-bold text-indigo-400 hover:text-indigo-300 underline cursor-pointer"
                      >
                        Sign In here
                      </button>
                    </p>
                  ) : isForgot ? (
                    <p className="text-xs text-slate-400">
                      Remembered your password?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setMode('employee');
                          setError('');
                        }}
                        className="font-bold text-indigo-400 hover:text-indigo-300 underline cursor-pointer"
                      >
                        Back to Sign In
                      </button>
                    </p>
                  ) : (
                    <p className="text-xs text-slate-400">
                      New to OKAASAN?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setMode('signup');
                          setError('');
                        }}
                        className="font-bold text-indigo-400 hover:text-indigo-300 underline cursor-pointer"
                      >
                        Create an account (Sign Up)
                      </button>
                      {' · '}
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setError('');
                        }}
                        className="font-bold text-amber-400 hover:text-amber-300 underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </p>
                  )}
                </div>
              </form>
            </div>
              </div>
            </div>
          )}

        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-6 bg-slate-950 text-center text-xs text-slate-500">
        <p>
          © 2026 OKAASAN. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
