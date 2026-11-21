import React, { useState } from 'react';
import { Dumbbell, ArrowRight, ShieldCheck, Sparkles, Mail, Lock, User as UserIcon, Scale, Ruler, Calendar, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const AuthPage: React.FC = () => {
  const [isLogin, setIsLogin] = useState<boolean>(true);
  const [isForgotPassword, setIsForgotPassword] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');

  const { login } = useAuth();

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('24');
  const [height, setHeight] = useState('178');
  const [weight, setWeight] = useState('76');
  const [gender, setGender] = useState('male');
  const [goal, setGoal] = useState<'weight_loss' | 'muscle_gain' | 'fat_loss' | 'weight_maintenance' | 'general_fitness'>('muscle_gain');

  const goals = [
    { id: 'muscle_gain', label: 'Muscle Gain', desc: 'Hypertrophy & progressive overload' },
    { id: 'fat_loss', label: 'Fat Loss', desc: 'Deficit & lean conditioning' },
    { id: 'weight_loss', label: 'Weight Loss', desc: 'Sustained healthy weight drop' },
    { id: 'weight_maintenance', label: 'Maintenance', desc: 'Body recomposition & balance' },
    { id: 'general_fitness', label: 'General Fitness', desc: 'Endurance, stamina & wellness' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (isForgotPassword) {
        const res = await api.forgotPassword(email);
        setSuccessMsg(res.message || 'Reset instructions sent to your email.');
        return;
      }

      if (isLogin) {
        const res = await api.login({ email, password });
        login(res.token, res.user);
      } else {
        const res = await api.register({
          email,
          password,
          name,
          age: parseInt(age),
          height: parseFloat(height),
          weight: parseFloat(weight),
          gender,
          goal
        });
        login(res.token, res.user);
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoFill = () => {
    setEmail('athlete@getfit.ai');
    setPassword('GetFit2026!');
    setName('Alex Vance');
    setAge('26');
    setHeight('180');
    setWeight('78');
    setGoal('muscle_gain');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Container */}
      <div className="w-full max-w-xl glass-panel rounded-3xl border border-zinc-800/80 shadow-2xl p-6 sm:p-10 relative z-10 animate-in fade-in duration-300">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-500 to-green-400 text-black shadow-[0_0_25px_rgba(34,197,94,0.5)] mb-3">
            <Dumbbell className="w-8 h-8 font-black" />
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight font-display">
            GET<span className="text-emerald-400">FIT</span>
          </h1>
          <p className="text-xs text-zinc-400 mt-1 uppercase tracking-widest font-semibold">
            Track Your Body • Fuel Your Goals • Become Stronger
          </p>
        </div>

        {/* Tab Switcher */}
        {!isForgotPassword && (
          <div className="flex rounded-2xl bg-zinc-900/80 p-1 border border-zinc-800 mb-6">
            <button
              type="button"
              onClick={() => { setIsLogin(true); setError(''); }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isLogin
                  ? 'bg-emerald-500 text-black shadow-md font-extrabold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setIsLogin(false); setError(''); }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
                !isLogin
                  ? 'bg-emerald-500 text-black shadow-md font-extrabold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3.5 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-medium flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isForgotPassword ? (
            <div>
              <label className="block text-xs font-bold text-zinc-300 uppercase tracking-wider mb-2">
                Registered Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-zinc-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="athlete@domain.com"
                  className="w-full pl-10 pr-4 py-3 rounded-2xl bg-zinc-900/90 border border-zinc-800 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          ) : (
            <>
              {!isLogin && (
                <div>
                  <label className="block text-xs font-bold text-zinc-300 uppercase tracking-wider mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <UserIcon className="absolute left-3.5 top-3.5 w-4 h-4 text-zinc-500" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Marcus Miller"
                      className="w-full pl-10 pr-4 py-3 rounded-2xl bg-zinc-900/90 border border-zinc-800 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-zinc-300 uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-zinc-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="athlete@domain.com"
                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-zinc-900/90 border border-zinc-800 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-xs font-bold text-zinc-300 uppercase tracking-wider">
                    Password
                  </label>
                  {isLogin && (
                    <button
                      type="button"
                      onClick={() => setIsForgotPassword(true)}
                      className="text-xs text-emerald-400 hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-zinc-500" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-zinc-900/90 border border-zinc-800 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Physical Parameters & Goals (Sign Up Only) */}
              {!isLogin && (
                <div className="space-y-4 pt-2">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1">Age</label>
                      <input
                        type="number"
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1">Height (cm)</label>
                      <input
                        type="number"
                        value={height}
                        onChange={(e) => setHeight(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1">Weight (kg)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={weight}
                        onChange={(e) => setWeight(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-300 uppercase tracking-wider mb-2">
                      Primary Fitness Goal
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {goals.map((g) => (
                        <div
                          key={g.id}
                          onClick={() => setGoal(g.id as any)}
                          className={`p-3 rounded-2xl border cursor-pointer transition-all ${
                            goal === g.id
                              ? 'bg-emerald-500/20 border-emerald-500 text-white shadow-[0_0_15px_rgba(34,197,94,0.15)]'
                              : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                          }`}
                        >
                          <p className="text-xs font-bold text-white">{g.label}</p>
                          <p className="text-[10px] text-zinc-400 mt-0.5">{g.desc}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-neon-btn flex items-center justify-center gap-2 mt-4 text-sm disabled:opacity-50"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                Processing...
              </span>
            ) : isForgotPassword ? (
              <span>Send Reset Instructions</span>
            ) : isLogin ? (
              <>
                <span>Sign In to Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              <>
                <span>Create My Fitness Account</span>
                <Sparkles className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {isForgotPassword && (
          <div className="mt-4 text-center">
            <button
              onClick={() => { setIsForgotPassword(false); setIsLogin(true); }}
              className="text-xs text-zinc-400 hover:text-white"
            >
              Back to Sign In
            </button>
          </div>
        )}

        {/* Demo Fast Fill Helper */}
        <div className="mt-6 pt-6 border-t border-zinc-800/80 flex items-center justify-between text-xs text-zinc-500">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" /> Private & Secure
          </span>
          <button
            type="button"
            onClick={handleDemoFill}
            className="text-emerald-400 hover:underline font-semibold"
          >
            Fill Demo Profile
          </button>
        </div>
      </div>
    </div>
  );
};

