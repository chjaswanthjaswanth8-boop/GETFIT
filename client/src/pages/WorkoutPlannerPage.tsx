import React, { useState, useEffect } from 'react';
import {
  Dumbbell,
  Plus,
  Trash2,
  Save,
  CheckCircle,
  Timer,
  Sparkles,
  ArrowRight,
  Flame,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { api } from '../services/api';
import { WorkoutDay, Exercise, WorkoutHistoryItem } from '../types';
import { RestTimerModal } from '../components/RestTimerModal';

export const WorkoutPlannerPage: React.FC = () => {
  const [split, setSplit] = useState<WorkoutDay[]>([]);
  const [selectedDay, setSelectedDay] = useState<string>('Monday');
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [notice, setNotice] = useState<string>('');

  // Day editor state
  const [dayTitle, setDayTitle] = useState('');
  const [isRestDay, setIsRestDay] = useState(false);
  const [dayNotes, setDayNotes] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);

  // Rest Timer Modal
  const [timerOpen, setTimerOpen] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(60);
  const [timerExercise, setTimerExercise] = useState('');

  // AI Assistant Suggestions
  const [aiSuggestions, setAiSuggestions] = useState<any | null>(null);
  const [loadingAi, setLoadingAi] = useState<boolean>(false);

  // History
  const [history, setHistory] = useState<WorkoutHistoryItem[]>([]);

  const fetchSplit = async () => {
    try {
      setLoading(true);
      const res = await api.getSplit();
      if (res && res.split) {
        setSplit(res.split);
        loadDayData(res.split, selectedDay);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await api.getWorkoutHistory();
      if (res && res.history) {
        setHistory(res.history);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchAiSuggestions = async () => {
    try {
      setLoadingAi(true);
      const res = await api.getWorkoutAiAssistant();
      setAiSuggestions(res);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingAi(false);
    }
  };

  useEffect(() => {
    fetchSplit();
    fetchHistory();
    fetchAiSuggestions();
  }, []);

  const loadDayData = (splitData: WorkoutDay[], dayName: string) => {
    const day = splitData.find(d => d.day_of_week === dayName);
    if (day) {
      setDayTitle(day.title);
      setIsRestDay(day.is_rest_day);
      setDayNotes(day.notes || '');
      setExercises(day.exercises || []);
    } else {
      setDayTitle('Rest & Recovery');
      setIsRestDay(true);
      setDayNotes('');
      setExercises([]);
    }
  };

  const handleSelectDay = (dayName: string) => {
    setSelectedDay(dayName);
    loadDayData(split, dayName);
  };

  const handleAddExercise = () => {
    setExercises(prev => [
      ...prev,
      {
        name: 'New Exercise',
        target_sets: 3,
        target_reps: 10,
        weight_kg: 20,
        rest_seconds: 60,
        notes: ''
      }
    ]);
  };

  const handleExerciseChange = (index: number, field: keyof Exercise, value: any) => {
    setExercises(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleRemoveExercise = (index: number) => {
    setExercises(prev => prev.filter((_, i) => i !== index));
  };

  const handleSaveDay = async () => {
    try {
      setSaving(true);
      await api.updateSplitDay(selectedDay, {
        title: dayTitle,
        is_rest_day: isRestDay,
        notes: dayNotes,
        exercises
      });

      setNotice(`${selectedDay} routine saved successfully! 🔥`);
      setTimeout(() => setNotice(''), 3000);
      fetchSplit();
    } catch (err: any) {
      alert('Failed to save day: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogCompletion = async () => {
    try {
      await api.logWorkout({
        workout_title: dayTitle,
        completed: true,
        duration_minutes: 50,
        calories_burned: 340,
        notes: dayNotes
      });
      setNotice(`Workout "${dayTitle}" marked as completed for today! ✅`);
      setTimeout(() => setNotice(''), 3000);
      fetchHistory();
    } catch (err: any) {
      alert('Failed to log workout: ' + err.message);
    }
  };

  const handleApplyAiSuggestion = (suggestion: any) => {
    if (suggestion.day === selectedDay) {
      setDayTitle(suggestion.suggested);
      setIsRestDay(false);
      setNotice(`Applied AI suggestion for ${selectedDay}! Tap "Save Routine" to persist.`);
    } else {
      handleSelectDay(suggestion.day);
      setDayTitle(suggestion.suggested);
      setIsRestDay(false);
      setNotice(`Loaded ${suggestion.day} with suggested routine!`);
    }
  };

  const daysList = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              Hypertrophy & Strength System
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white font-display mt-1">
              AI Workout Management & Split Planner
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Configure your 7-day training schedule, execute sets with rest timers, and receive intelligent progressive overload recommendations.
            </p>
          </div>

          <button
            onClick={handleLogCompletion}
            className="self-start sm:self-center px-5 py-2.5 rounded-2xl bg-neon-btn text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/20"
          >
            <CheckCircle className="w-4 h-4" />
            <span>Mark {selectedDay} Done</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{notice}</span>
        </div>
      )}

      {/* 7-Day Day Selector Bar */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
        {daysList.map((day) => {
          const dayData = split.find(d => d.day_of_week === day);
          const isSelected = selectedDay === day;

          return (
            <button
              key={day}
              onClick={() => handleSelectDay(day)}
              className={`px-4 py-3 rounded-2xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 ${
                isSelected
                  ? 'bg-emerald-500 text-black border-emerald-400 shadow-[0_0_15px_rgba(34,197,94,0.4)] scale-105'
                  : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
              }`}
            >
              <div className="text-[10px] uppercase opacity-75">{day.substring(0, 3)}</div>
              <div className="font-extrabold">{dayData ? dayData.title.split('&')[0] : 'Rest'}</div>
            </button>
          );
        })}
      </div>

      {/* Main Split Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Exercise List (2 columns on desktop) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-panel rounded-3xl p-6 border border-zinc-800">
            {/* Day Header Info */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800 mb-6">
              <div className="flex-1">
                <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1">{selectedDay} Workout Title</label>
                <input
                  type="text"
                  value={dayTitle}
                  onChange={(e) => setDayTitle(e.target.value)}
                  placeholder="e.g. Chest & Triceps"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm font-bold text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 cursor-pointer bg-zinc-900 px-3.5 py-2.5 rounded-xl border border-zinc-800">
                  <input
                    type="checkbox"
                    checked={isRestDay}
                    onChange={(e) => setIsRestDay(e.target.checked)}
                    className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
                  />
                  <span className="text-xs font-bold text-zinc-300">Rest Day</span>
                </label>

                <button
                  onClick={handleSaveDay}
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs flex items-center gap-1.5 shadow-md"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Routine'}</span>
                </button>
              </div>
            </div>

            {/* Exercises List */}
            {isRestDay ? (
              <div className="py-12 text-center text-zinc-500 text-xs">
                This day is marked as a Rest Day. Focus on active recovery, foam rolling, and stretching!
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    Prescribed Exercises ({exercises.length})
                  </h4>
                  <button
                    onClick={handleAddExercise}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Movement</span>
                  </button>
                </div>

                {exercises.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-6 text-center">No exercises added yet. Tap "Add Movement" to begin.</p>
                ) : (
                  exercises.map((ex, index) => (
                    <div
                      key={index}
                      className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-1">
                          <span className="w-6 h-6 rounded-lg bg-zinc-800 text-zinc-400 font-mono text-[10px] flex items-center justify-center font-bold">
                            {index + 1}
                          </span>
                          <input
                            type="text"
                            value={ex.name}
                            onChange={(e) => handleExerciseChange(index, 'name', e.target.value)}
                            className="bg-transparent font-bold text-sm text-white focus:outline-none w-full"
                          />
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setTimerSeconds(ex.rest_seconds || 60);
                              setTimerExercise(ex.name);
                              setTimerOpen(true);
                            }}
                            className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 text-xs flex items-center gap-1 font-semibold"
                            title="Start Rest Timer"
                          >
                            <Timer className="w-3.5 h-3.5" />
                            <span>{ex.rest_seconds}s</span>
                          </button>
                          <button
                            onClick={() => handleRemoveExercise(index)}
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Numeric Metrics Grid */}
                      <div className="grid grid-cols-4 gap-2 text-center text-xs">
                        <div className="p-2 rounded-xl bg-zinc-950/60 border border-zinc-800">
                          <span className="text-[9px] uppercase font-bold text-zinc-500">Sets</span>
                          <input
                            type="number"
                            value={ex.target_sets}
                            onChange={(e) => handleExerciseChange(index, 'target_sets', Number(e.target.value))}
                            className="w-full text-center font-extrabold text-white bg-transparent focus:outline-none"
                          />
                        </div>

                        <div className="p-2 rounded-xl bg-zinc-950/60 border border-zinc-800">
                          <span className="text-[9px] uppercase font-bold text-zinc-500">Reps</span>
                          <input
                            type="number"
                            value={ex.target_reps}
                            onChange={(e) => handleExerciseChange(index, 'target_reps', Number(e.target.value))}
                            className="w-full text-center font-extrabold text-white bg-transparent focus:outline-none"
                          />
                        </div>

                        <div className="p-2 rounded-xl bg-zinc-950/60 border border-zinc-800">
                          <span className="text-[9px] uppercase font-bold text-zinc-500">Weight (kg)</span>
                          <input
                            type="number"
                            step="0.5"
                            value={ex.weight_kg}
                            onChange={(e) => handleExerciseChange(index, 'weight_kg', Number(e.target.value))}
                            className="w-full text-center font-extrabold text-emerald-400 bg-transparent focus:outline-none"
                          />
                        </div>

                        <div className="p-2 rounded-xl bg-zinc-950/60 border border-zinc-800">
                          <span className="text-[9px] uppercase font-bold text-zinc-500">Rest (s)</span>
                          <input
                            type="number"
                            value={ex.rest_seconds}
                            onChange={(e) => handleExerciseChange(index, 'rest_seconds', Number(e.target.value))}
                            className="w-full text-center font-extrabold text-white bg-transparent focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: AI Workout Assistant & History */}
        <div className="space-y-6">
          {/* AI Workout Assistant Suggestions Card */}
          <div className="glass-panel rounded-3xl p-6 border border-zinc-800 relative overflow-hidden">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-5 h-5 text-emerald-400" />
              <h3 className="text-base font-black text-white">AI Workout Assistant</h3>
            </div>

            {loadingAi ? (
              <p className="text-xs text-zinc-500 py-4 text-center">Analyzing training split & recovery...</p>
            ) : aiSuggestions ? (
              <div className="space-y-4">
                <p className="text-xs text-zinc-300 leading-relaxed bg-zinc-900/60 p-3 rounded-2xl border border-zinc-800">
                  {aiSuggestions.analysis}
                </p>

                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    Recommended Modifications:
                  </p>
                  {aiSuggestions.suggested_changes?.map((s: any, idx: number) => (
                    <div
                      key={idx}
                      className="p-3 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-white">
                        <span>{s.day}: {s.suggested}</span>
                      </div>
                      <p className="text-[11px] text-zinc-400">{s.reason}</p>
                      <button
                        onClick={() => handleApplyAiSuggestion(s)}
                        className="text-[11px] font-bold text-emerald-400 hover:underline flex items-center gap-1 pt-1"
                      >
                        <span>Apply Suggestion</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300">
                  <strong>Recovery Note:</strong> {aiSuggestions.recovery_note}
                </div>
              </div>
            ) : null}
          </div>

          {/* Workout History */}
          <div className="glass-panel rounded-3xl p-6 border border-zinc-800">
            <h3 className="text-base font-black text-white mb-3">Recent Workout Logs</h3>
            {history.length === 0 ? (
              <p className="text-xs text-zinc-500 py-4 text-center">No workouts completed yet.</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {history.map((h) => (
                  <div
                    key={h.id}
                    className="p-3 rounded-2xl bg-zinc-900/60 border border-zinc-800 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-bold text-white">{h.workout_title}</p>
                      <p className="text-[10px] text-zinc-500">{h.date} • {h.duration_minutes} mins</p>
                    </div>
                    <span className="text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full text-[10px]">
                      {h.calories_burned} kcal
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Rest Timer Modal */}
      <RestTimerModal
        isOpen={timerOpen}
        initialSeconds={timerSeconds}
        exerciseName={timerExercise}
        onClose={() => setTimerOpen(false)}
      />
    </div>
  );
};

