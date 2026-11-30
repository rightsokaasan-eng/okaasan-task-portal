import React, { useState, useEffect } from 'react';
import {
  X,
  Shield,
  User,
  Lock,
  UserPlus,
  LogIn,
  AlertCircle,
  ArrowRight
} from 'lucide-react';

export default function AuthModal({
  isOpen,
  onClose,
  initialMode = 'employee', // 'admin' | 'employee' | 'signup'
  onLoginSuccess
}) {
  const [mode, setMode] = useState(initialMode); // 'admin' | 'employee' | 'signup'
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    name: '',
    role: 'employee'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError('');
    if (initialMode === 'admin') {
      setFormData({ username: '', password: '', name: '', role: 'admin' });
    } else if (initialMode === 'employee') {
      setFormData({ username: '', password: '', name: '', role: 'employee' });
    } else {
      setFormData({ username: '', password: '', name: '', role: 'employee' });
    }
  }, [initialMode, isOpen]);

  if (!isOpen) return null;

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
            role: formData.role
          })
        });

        const data = await res.json();
        if (res.ok) {
          onLoginSuccess(data.user);
          onClose();
        } else {
          setError(data.error || 'Registration failed');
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
            expectedRole: mode // 'admin' or 'employee'
          })
        });

        const data = await res.json();
        if (res.ok) {
          onLoginSuccess(data.user);
          onClose();
        } else {
          setError(data.error || 'Login failed');
        }
      }
    } catch (err) {
      console.error('Auth error:', err);
      setError('Network error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const isAdminMode = mode === 'admin';
  const isEmployeeMode = mode === 'employee';
  const isSignUp = mode === 'signup';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden transition-all animate-in zoom-in-95 duration-200">
        {/* Top Header Banner with Role-Specific Styling */}
        <div
          className={`px-6 py-5 border-b relative ${
            isAdminMode
              ? 'bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 text-white'
              : isEmployeeMode
              ? 'bg-gradient-to-r from-indigo-900 via-blue-900 to-slate-900 text-white'
              : 'bg-gradient-to-r from-slate-900 via-violet-950 to-indigo-950 text-white'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className={`p-2.5 rounded-2xl ${
                  isAdminMode
                    ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                    : isEmployeeMode
                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                }`}
              >
                {isAdminMode && <Shield className="h-6 w-6 text-purple-300" />}
                {isEmployeeMode && <User className="h-6 w-6 text-blue-300" />}
                {isSignUp && <UserPlus className="h-6 w-6 text-emerald-300" />}
              </div>
              <div>
                <h3 className="text-lg font-bold">
                  {isAdminMode && 'Admin Portal Sign In'}
                  {isEmployeeMode && 'Employee Portal Sign In'}
                  {isSignUp && 'Create New Account'}
                </h3>
                <p className="text-xs text-slate-300">
                  {isAdminMode && 'Full privileges: Add, edit & delete tasks'}
                  {isEmployeeMode && 'Employee privileges: Add & update tasks'}
                  {isSignUp && 'Register as an Admin or Employee'}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Quick Mode Toggle Tabs */}
          <div className="flex items-center bg-black/20 p-1 rounded-xl mt-4 border border-white/10 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('admin');
                setError('');
              }}
              className={`flex-1 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                isAdminMode
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Admin Portal</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('employee');
                setError('');
              }}
              className={`flex-1 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                isEmployeeMode
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <User className="h-3.5 w-3.5" />
              <span>Employee Portal</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
              }}
              className={`flex-1 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                isSignUp
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Sign Up</span>
            </button>
          </div>
        </div>

        {/* Modal Form Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Registration Extra Fields: Name & Role */}
          {isSignUp && (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Rahul Sharma"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Select Role <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, role: 'employee' })}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      formData.role === 'employee'
                        ? 'bg-blue-50 border-blue-500 text-blue-700 ring-1 ring-blue-500'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <User className="h-3.5 w-3.5" />
                    <span>Employee (Add Only)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, role: 'admin' })}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      formData.role === 'admin'
                        ? 'bg-purple-50 border-purple-500 text-purple-700 ring-1 ring-purple-500'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Shield className="h-3.5 w-3.5" />
                    <span>Admin (Add & Delete)</span>
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Username */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Username <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <User className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Choose a username"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Password <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="password"
                placeholder="Enter password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className={`w-full py-2.5 px-4 rounded-xl text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 ${
              isAdminMode
                ? 'bg-purple-600 hover:bg-purple-700 shadow-purple-200'
                : isEmployeeMode
                ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-200'
                : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200'
            } ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
          >
            {loading ? (
              <span className="inline-block animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
            ) : (
              <>
                {isSignUp ? <UserPlus className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
                <span>
                  {isSignUp
                    ? 'Register & Get Started'
                    : isAdminMode
                    ? 'Sign In to Admin Panel'
                    : 'Sign In to Employee Panel'}
                </span>
                <ArrowRight className="h-4 w-4 ml-1" />
              </>
            )}
          </button>

          {/* Bottom Switch Link */}
          <div className="text-center pt-2">
            {isSignUp ? (
              <p className="text-xs text-slate-600">
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('employee');
                    setError('');
                  }}
                  className="font-bold text-indigo-600 hover:text-indigo-800 underline"
                >
                  Sign In here
                </button>
              </p>
            ) : (
              <p className="text-xs text-slate-600">
                New to TaskFlow?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError('');
                  }}
                  className="font-bold text-indigo-600 hover:text-indigo-800 underline"
                >
                  Create an account (Sign Up)
                </button>
              </p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
