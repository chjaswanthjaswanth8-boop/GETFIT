import React, { useState, useEffect } from 'react';
import {
  Flame,
  Footprints,
  UtensilsCrossed,
  Droplet,
  Dumbbell,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Plus,
  ArrowRight,
  Sparkles,
  Calendar
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { DashboardData } from '../types';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatRing } from '../components/StatRing';
import { WaterCupAnimation } from '../components/WaterCupAnimation';

interface DashboardProps {
  onNavigate: (page: string) => void;
}

export const DashboardPage: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.getDashboardToday();
      setData(res);

      if (res.daily_score >= 80) {
        // Trigger small celebratory confetti
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.8 },
          colors: ['#22c55e', '#10b981', '#00ff66', '#ffffff']
        });
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleQuickAddWater = async (ml: number) => {
    try {
      await api.addWater(ml);
      fetchDashboard();
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleReminder = async (id: number) => {
    try {
      await api.toggleReminderComplete(id);
      fetchDashboard();
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogWorkout = async () => {
    if (!data) return;
    try {
      await api.logWorkout({
        workout_title: data.workout.title,
        completed: !data.workout.completed,
        duration_minutes: 50,
        calories_burned: 350
      });
      fetchDashboard();
    } catch (e) {
      console.error(e);
    }
  };

  if (loading && !data) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Loading Fitness Data...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 text-center glass-panel rounded-3xl border border-red-500/30">
        <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
        <p className="text-white font-bold">{error || 'Could not load data'}</p>
        <button
          onClick={fetchDashboard}
          className="mt-4 px-4 py-2 rounded-xl bg-emerald-500 text-black font-bold text-xs"
        >
          Retry
        </button>
      </div>
    );
  }

  const { steps, nutrition, water, workout, reminders, daily_score, total_calories_burned } = data;

  const isOnTrack = daily_score >= 65;

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16">
      {/* Welcome & Daily Summary Card */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                {data.day_of_week} Focus
              </span>
              <span className="text-xs text-zinc-400 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> {data.date}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white font-display">
              Ready to crush it, <span className="text-emerald-400">{user?.name || 'Athlete'}</span>?
            </h2>
            <p className="text-xs text-zinc-300 mt-1 max-w-xl leading-relaxed">
              Target goal: <span className="text-white font-bold capitalize">{user?.goal.replace('_', ' ')}</span>.
              Keep tracking meals and hitting your macro targets.
            </p>
          </div>

          {/* Daily Status Indicator Badge */}
          <div className="flex items-center gap-4 bg-zinc-900/80 p-3.5 rounded-2xl border border-zinc-800 shrink-0">
            <StatRing
              percentage={daily_score}
              size={90}
              strokeWidth={8}
              value={`${daily_score}%`}
              subValue="Score"
              color={daily_score >= 70 ? '#22c55e' : '#f59e0b'}
            />
            <div>
              <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Daily Status</p>
              <p className={`text-base font-black ${isOnTrack ? 'text-emerald-400' : 'text-amber-400'}`}>
                {isOnTrack ? '🔥 ON TRACK' : '⚡ NEEDS FUEL'}
              </p>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                {isOnTrack
                  ? 'Consistent progress toward goals'
                  : 'Log meals & workout to complete'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Primary KPI Circular Rings Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Step Ring */}
        <div
          onClick={() => onNavigate('steps')}
          className="glass-panel glass-panel-hover rounded-3xl p-5 border border-zinc-800 cursor-pointer flex flex-col items-center text-center relative group"
        >
          <div className="w-full flex justify-between items-center mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Step Target</span>
            <Footprints className="w-4 h-4 text-emerald-400" />
          </div>
          <StatRing
            percentage={Math.round((steps.completed / steps.target) * 100)}
            size={120}
            strokeWidth={9}
            color="#22c55e"
            value={steps.completed.toLocaleString()}
            subValue={`of ${(steps.target / 1000).toFixed(0)}k`}
          />
          <div className="mt-3 text-xs text-zinc-400 flex justify-between w-full pt-2 border-t border-zinc-800/80">
            <span>{steps.distance_km} km</span>
            <span className="text-emerald-400 font-semibold">{steps.calories_burned} kcal</span>
          </div>
        </div>

        {/* Calories Burned vs Consumed */}
        <div
          onClick={() => onNavigate('food')}
          className="glass-panel glass-panel-hover rounded-3xl p-5 border border-zinc-800 cursor-pointer flex flex-col items-center text-center relative group"
        >
          <div className="w-full flex justify-between items-center mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Calories Fuel</span>
            <Flame className="w-4 h-4 text-orange-400" />
          </div>
          <StatRing
            percentage={Math.round((nutrition.calories_consumed / nutrition.target_calories) * 100)}
            size={120}
            strokeWidth={9}
            color="#f97316"
            value={nutrition.calories_consumed}
            subValue={`/ ${nutrition.target_calories}`}
          />
          <div className="mt-3 text-xs text-zinc-400 flex justify-between w-full pt-2 border-t border-zinc-800/80">
            <span>Burned: ~{total_calories_burned}</span>
            <span className="text-orange-400 font-semibold">
              {Math.max(0, nutrition.target_calories - nutrition.calories_consumed)} left
            </span>
          </div>
        </div>

        {/* Protein Macro Ring */}
        <div
          onClick={() => onNavigate('food')}
          className="glass-panel glass-panel-hover rounded-3xl p-5 border border-zinc-800 cursor-pointer flex flex-col items-center text-center relative group"
        >
          <div className="w-full flex justify-between items-center mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Protein Target</span>
            <UtensilsCrossed className="w-4 h-4 text-emerald-400" />
          </div>
          <StatRing
            percentage={Math.round((nutrition.protein / nutrition.target_protein) * 100)}
            size={120}
            strokeWidth={9}
            color="#10b981"
            value={`${nutrition.protein}g`}
            subValue={`of ${nutrition.target_protein}g`}
          />
          <div className="mt-3 text-xs text-zinc-400 flex justify-between w-full pt-2 border-t border-zinc-800/80">
            <span>Carbs: {nutrition.carbs}g</span>
            <span className="text-emerald-400 font-semibold">Fat: {nutrition.fat}g</span>
          </div>
        </div>

        {/* Water Ring */}
        <div
          onClick={() => onNavigate('water')}
          className="glass-panel glass-panel-hover rounded-3xl p-5 border border-zinc-800 cursor-pointer flex flex-col items-center text-center relative group"
        >
          <div className="w-full flex justify-between items-center mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Water Hydration</span>
            <Droplet className="w-4 h-4 text-cyan-400" />
          </div>
          <StatRing
            percentage={water.percentage}
            size={120}
            strokeWidth={9}
            color="#06b6d4"
            value={`${(water.consumed_ml / 1000).toFixed(1)}L`}
            subValue={`of ${(water.target_ml / 1000).toFixed(1)}L`}
          />
          <div className="mt-3 text-xs text-zinc-400 flex justify-between w-full pt-2 border-t border-zinc-800/80">
            <span>{water.glasses} Glasses</span>
            <span className="text-cyan-400 font-semibold">{water.percentage}%</span>
          </div>
        </div>
      </div>

      {/* Main Content Grid: Left Workouts & Nutrition, Right Water & Reminders */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Workout Status Card (2 columns on desktop) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Today's Workout Focus */}
          <div className="glass-panel rounded-3xl p-6 border border-zinc-800">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  <Dumbbell className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Today's Session</span>
                  <h3 className="text-lg font-black text-white">{workout.title}</h3>
                </div>
              </div>

              <button
                onClick={handleLogWorkout}
                className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  workout.completed
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                    : 'bg-neon-btn'
                }`}
              >
                <CheckCircle className="w-4 h-4" />
                <span>{workout.completed ? 'Workout Done ✅' : 'Mark Completed'}</span>
              </button>
            </div>

            {/* Exercises List */}
            {workout.exercises && workout.exercises.length > 0 ? (
              <div className="space-y-2 mt-4">
                {workout.exercises.slice(0, 4).map((ex, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 rounded-2xl bg-zinc-900/60 border border-zinc-800/60 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-lg bg-zinc-800 text-zinc-400 font-mono flex items-center justify-center text-[10px]">
                        0{idx + 1}
                      </span>
                      <div>
                        <p className="font-bold text-white">{ex.name}</p>
                        <p className="text-[10px] text-zinc-400">{ex.notes || `${ex.rest_seconds}s rest tempo`}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-emerald-400">{ex.target_sets} sets × {ex.target_reps} reps</span>
                      {ex.weight_kg > 0 && <span className="text-zinc-500 ml-1.5">({ex.weight_kg}kg)</span>}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-500 py-3">Scheduled Rest & Muscle Recovery Day. Stay hydrated!</p>
            )}

            <div className="mt-4 pt-4 border-t border-zinc-800/80 flex items-center justify-between">
              <span className="text-xs text-zinc-400">Total Exercises: {workout.exercise_count}</span>
              <button
                onClick={() => onNavigate('workouts')}
                className="text-xs text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1"
              >
                <span>Open Full Split & Rest Timer</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Today's Meals Quick Log */}
          <div className="glass-panel rounded-3xl p-6 border border-zinc-800">
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Fuel Consumed</span>
                <h3 className="text-lg font-black text-white">Daily Meals Breakdown</h3>
              </div>
              <button
                onClick={() => onNavigate('food')}
                className="px-3.5 py-2 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-bold transition-all flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Scan Food with AI</span>
              </button>
            </div>

            {nutrition.meals.length === 0 ? (
              <div className="p-8 text-center bg-zinc-900/40 rounded-2xl border border-zinc-800/60">
                <UtensilsCrossed className="w-8 h-8 text-zinc-600 mx-auto mb-2" />
                <p className="text-xs text-zinc-400 font-medium">No meals logged yet today.</p>
                <p className="text-[11px] text-zinc-500 mt-1">Upload a meal photo or add foods manually to count macros.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {nutrition.meals.map((meal) => (
                  <div
                    key={meal.id}
                    className="p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      {meal.image_url ? (
                        <img
                          src={meal.image_url}
                          alt={meal.food_name}
                          className="w-10 h-10 rounded-xl object-cover border border-emerald-500/30"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                          <UtensilsCrossed className="w-5 h-5" />
                        </div>
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white">{meal.food_name}</span>
                          <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 font-semibold">
                            {meal.meal_type}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400">{meal.portion_size}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-black text-orange-400">{meal.calories} kcal</p>
                      <p className="text-[10px] text-zinc-400">P: {meal.protein}g • C: {meal.carbs}g • F: {meal.fat}g</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Water Tracker & Reminders */}
        <div className="space-y-6">
          {/* Smart Water Visual */}
          <div className="glass-panel rounded-3xl p-6 border border-zinc-800 text-center">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Hydration Monitor</span>
              <Droplet className="w-4 h-4 text-cyan-400" />
            </div>

            <WaterCupAnimation
              currentMl={water.consumed_ml}
              targetMl={water.target_ml}
              percentage={water.percentage}
              onQuickAdd={handleQuickAddWater}
            />

            <div className="mt-4 pt-4 border-t border-zinc-800/80 flex justify-between text-xs text-zinc-400">
              <span>Goal: {water.target_ml}ml</span>
              <span className="text-cyan-400 font-bold">{water.remaining_ml}ml remaining</span>
            </div>
          </div>

          {/* Daily Reminders Checklist */}
          <div className="glass-panel rounded-3xl p-6 border border-zinc-800">
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Daily Habits</span>
                <h3 className="text-base font-black text-white">Supplement Checklist</h3>
              </div>
              <button
                onClick={() => onNavigate('reminders')}
                className="text-xs text-emerald-400 hover:underline font-bold"
              >
                Manage
              </button>
            </div>

            <div className="space-y-2.5">
              {reminders.map((r) => (
                <div
                  key={r.id}
                  onClick={() => handleToggleReminder(r.id)}
                  className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                    r.completed_today
                      ? 'bg-emerald-500/10 border-emerald-500/40 opacity-75'
                      : 'bg-zinc-900/60 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-5 h-5 rounded-lg flex items-center justify-center transition-colors ${
                        r.completed_today ? 'bg-emerald-500 text-black' : 'border border-zinc-600'
                      }`}
                    >
                      {r.completed_today && <CheckCircle className="w-3.5 h-3.5" />}
                    </div>
                    <div>
                      <p className={`text-xs font-bold ${r.completed_today ? 'text-zinc-400 line-through' : 'text-white'}`}>
                        {r.title}
                      </p>
                      <p className="text-[10px] text-zinc-500">{r.description || r.time}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                    {r.time}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

