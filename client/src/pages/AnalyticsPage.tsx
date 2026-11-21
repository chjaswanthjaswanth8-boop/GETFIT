import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  Download,
  Calendar,
  Flame,
  UtensilsCrossed,
  Droplet,
  Footprints,
  Dumbbell,
  Scale
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const AnalyticsPage: React.FC = () => {
  const { user } = useAuth();
  const [period, setPeriod] = useState<number>(7);
  const [analytics, setAnalytics] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchAnalytics = async (days: number) => {
    try {
      setLoading(true);
      const res = await api.getAnalytics(days);
      setAnalytics(res);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics(period);
  }, [period]);

  const handlePrint = () => {
    window.print();
  };

  if (loading && !analytics) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Compiling Analytics Data...</p>
      </div>
    );
  }

  const { averages, targets, trend, weight_history } = analytics || {};

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16 print:p-0">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              Longitudinal Intelligence
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white font-display mt-1">
              Fitness Analytics & Comprehensive Reports
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Track multi-week compliance across caloric intake, macronutrient distribution, daily ambulation, and weight velocity.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Period Filters */}
            <div className="flex rounded-2xl bg-zinc-900 p-1 border border-zinc-800">
              {[7, 30, 90].map((d) => (
                <button
                  key={d}
                  onClick={() => setPeriod(d)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    period === d
                      ? 'bg-emerald-500 text-black shadow-md font-extrabold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {d}D
                </button>
              ))}
            </div>

            <button
              onClick={handlePrint}
              className="px-4 py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-white flex items-center gap-2"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>Print Report</span>
            </button>
          </div>
        </div>
      </div>

      {/* Printable Report Header (Visible only when printing) */}
      <div className="hidden print:block text-black p-4 border-b">
        <h1 className="text-2xl font-black">GETFIT – Official Athlete Progress Report</h1>
        <p className="text-sm text-gray-600">
          Athlete: {user?.name} | Goal: {user?.goal} | Generated: {new Date().toLocaleDateString()}
        </p>
      </div>

      {/* Summary KPI Cards Grid */}
      {averages && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="glass-panel rounded-3xl p-4 border border-zinc-800 text-center">
            <span className="text-[10px] uppercase font-bold text-zinc-500">Avg Steps</span>
            <p className="text-lg font-black text-emerald-400 mt-1">{averages.daily_steps.toLocaleString()}</p>
            <span className="text-[10px] text-zinc-500">Goal: {targets?.steps?.toLocaleString()}</span>
          </div>

          <div className="glass-panel rounded-3xl p-4 border border-zinc-800 text-center">
            <span className="text-[10px] uppercase font-bold text-zinc-500">Avg Calories</span>
            <p className="text-lg font-black text-orange-400 mt-1">{averages.daily_calories} <span className="text-xs">kcal</span></p>
            <span className="text-[10px] text-zinc-500">Target: {targets?.calories}</span>
          </div>

          <div className="glass-panel rounded-3xl p-4 border border-zinc-800 text-center">
            <span className="text-[10px] uppercase font-bold text-zinc-500">Avg Protein</span>
            <p className="text-lg font-black text-emerald-400 mt-1">{averages.daily_protein}g</p>
            <span className="text-[10px] text-zinc-500">Target: {targets?.protein}g</span>
          </div>

          <div className="glass-panel rounded-3xl p-4 border border-zinc-800 text-center">
            <span className="text-[10px] uppercase font-bold text-zinc-500">Avg Water</span>
            <p className="text-lg font-black text-cyan-400 mt-1">{(averages.daily_water_ml / 1000).toFixed(1)}L</p>
            <span className="text-[10px] text-zinc-500">Target: {(targets?.water_ml / 1000).toFixed(1)}L</span>
          </div>

          <div className="glass-panel rounded-3xl p-4 border border-zinc-800 text-center">
            <span className="text-[10px] uppercase font-bold text-zinc-500">Workouts Done</span>
            <p className="text-lg font-black text-purple-400 mt-1">{averages.workouts_completed}</p>
            <span className="text-[10px] text-zinc-500">Total sessions</span>
          </div>

          <div className="glass-panel rounded-3xl p-4 border border-zinc-800 text-center">
            <span className="text-[10px] uppercase font-bold text-zinc-500">Compliance</span>
            <p className="text-lg font-black text-emerald-400 mt-1">{averages.workout_completion_rate}%</p>
            <span className="text-[10px] text-zinc-500">Split consistency</span>
          </div>
        </div>
      )}

      {/* Main Charts Row 1: Daily Steps vs Target & Calorie Trajectory */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Steps */}
        <div className="glass-panel rounded-3xl p-6 border border-zinc-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-[10px] uppercase font-bold text-zinc-500">Cardio Progression</span>
              <h3 className="text-base font-bold text-white">Daily Steps Trajectory</h3>
            </div>
            <Footprints className="w-5 h-5 text-emerald-400" />
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="displayDate" stroke="#71717a" tick={{ fontSize: 10 }} />
                <YAxis stroke="#71717a" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#12141c',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderRadius: '16px',
                    color: '#fff',
                    fontSize: '12px'
                  }}
                />
                <Bar dataKey="steps" fill="#22c55e" radius={[6, 6, 0, 0]} name="Steps Count" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Calories Intake */}
        <div className="glass-panel rounded-3xl p-6 border border-zinc-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-[10px] uppercase font-bold text-zinc-500">Fuel & Nutrition</span>
              <h3 className="text-base font-bold text-white">Calorie Balance Trajectory</h3>
            </div>
            <Flame className="w-5 h-5 text-orange-400" />
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="displayDate" stroke="#71717a" tick={{ fontSize: 10 }} />
                <YAxis stroke="#71717a" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#12141c',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderRadius: '16px',
                    color: '#fff',
                    fontSize: '12px'
                  }}
                />
                <Line type="monotone" dataKey="calories_consumed" stroke="#f97316" strokeWidth={3} dot={{ r: 4 }} name="Calories Consumed (kcal)" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Main Charts Row 2: Macronutrient Breakdown & Weight Progression */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Macronutrient Trends */}
        <div className="glass-panel rounded-3xl p-6 border border-zinc-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-[10px] uppercase font-bold text-zinc-500">Macronutrients</span>
              <h3 className="text-base font-bold text-white">Daily Protein, Carbs & Fat</h3>
            </div>
            <UtensilsCrossed className="w-5 h-5 text-emerald-400" />
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="displayDate" stroke="#71717a" tick={{ fontSize: 10 }} />
                <YAxis stroke="#71717a" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#12141c',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderRadius: '16px',
                    color: '#fff',
                    fontSize: '12px'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="protein" fill="#10b981" radius={[4, 4, 0, 0]} name="Protein (g)" />
                <Bar dataKey="carbs" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Carbs (g)" />
                <Bar dataKey="fat" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Fat (g)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Weight Progression Velocity */}
        <div className="glass-panel rounded-3xl p-6 border border-zinc-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-[10px] uppercase font-bold text-zinc-500">Scale Weight History</span>
              <h3 className="text-base font-bold text-white">Body Mass Velocity</h3>
            </div>
            <Scale className="w-5 h-5 text-emerald-400" />
          </div>

          <div className="h-64 w-full">
            {weight_history && weight_history.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weight_history}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="date" stroke="#71717a" tick={{ fontSize: 10 }} />
                  <YAxis stroke="#71717a" domain={['dataMin - 2', 'dataMax + 2']} tick={{ fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#12141c',
                      borderColor: 'rgba(255,255,255,0.1)',
                      borderRadius: '16px',
                      color: '#fff',
                      fontSize: '12px'
                    }}
                  />
                  <Line type="monotone" dataKey="weight_kg" stroke="#22c55e" strokeWidth={3} dot={{ r: 4 }} name="Weight (kg)" />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-zinc-500">
                Log body weight in "Settings" or "Body Analyzer" to generate weight velocity trends.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

