import React, { useState, useEffect } from 'react';
import {
  Bell,
  Plus,
  Clock,
  Calendar,
  CheckCircle,
  Trash2,
  Edit2,
  Sparkles,
  Check,
  AlertCircle,
  BellRing
} from 'lucide-react';
import { api } from '../services/api';
import { Reminder } from '../types';

export const RemindersPage: React.FC = () => {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [time, setTime] = useState('18:00');
  const [repeat, setRepeat] = useState<'daily' | 'weekdays' | 'weekly' | 'custom' | 'once'>('daily');
  const [notice, setNotice] = useState('');

  const fetchReminders = async () => {
    try {
      setLoading(true);
      const res = await api.getReminders();
      if (res && res.reminders) {
        setReminders(res.reminders);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReminders();
  }, []);

  const handleOpenAdd = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setTime('18:00');
    setRepeat('daily');
    setModalOpen(true);
  };

  const handleOpenEdit = (r: Reminder) => {
    setEditingId(r.id);
    setTitle(r.title);
    setDescription(r.description);
    setTime(r.time);
    setRepeat(r.repeat_frequency);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !time) return;

    try {
      if (editingId) {
        await api.updateReminder(editingId, {
          title,
          description,
          time,
          repeat_frequency: repeat,
          notification_type: 'browser'
        });
        setNotice('Reminder updated!');
      } else {
        await api.createReminder({
          title,
          description,
          time,
          repeat_frequency: repeat,
          notification_type: 'browser'
        });
        setNotice('New reminder created!');
      }

      setTimeout(() => setNotice(''), 3000);
      setModalOpen(false);
      fetchReminders();
    } catch (err: any) {
      alert('Failed to save reminder: ' + err.message);
    }
  };

  const handleToggleComplete = async (id: number) => {
    try {
      await api.toggleReminderComplete(id);
      fetchReminders();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this reminder?')) return;
    try {
      await api.deleteReminder(id);
      setReminders(prev => prev.filter(r => r.id !== id));
    } catch (e) {
      console.error(e);
    }
  };

  const handleRequestPermission = () => {
    if ('Notification' in window) {
      Notification.requestPermission().then((permission) => {
        if (permission === 'granted') {
          new Notification('GETFIT Reminders Enabled 🔥', {
            body: 'You will receive scheduled alerts for supplements, hydration, and workouts.',
            icon: '/default-bg.jpg'
          });
          setNotice('Browser notifications activated!');
          setTimeout(() => setNotice(''), 3000);
        } else {
          alert('Notification permission was denied.');
        }
      });
    }
  };

  const presets = [
    { title: 'Creatine Monohydrate (5g)', desc: 'Take with carbs post-workout', time: '18:00', rep: 'daily' },
    { title: 'Whey Protein Shake', desc: 'Optimal anabolic window recovery', time: '17:30', rep: 'daily' },
    { title: 'Soak Almonds & Walnuts', desc: 'Overnight soak for enzyme activation', time: '21:30', rep: 'daily' },
    { title: 'Morning Hydration & Electrolytes', desc: '500ml water + pinch of pink salt', time: '07:30', rep: 'daily' },
    { title: 'Prepare Gym Gear & Shaker', desc: 'Pack straps, belt and pre-workout', time: '21:00', rep: 'weekdays' },
    { title: 'Sleep & CNS Recovery (Lights Out)', desc: 'Aim for 8 hours restorative sleep', time: '22:30', rep: 'daily' },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              Habit & Supplement Discipline
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white font-display mt-1">
              Daily Supplement & Habit Reminders
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Never miss your creatine, protein shakes, hydration windows, or sleep schedules. Persistent alerts backed by browser notifications.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleRequestPermission}
              className="px-4 py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-300 flex items-center gap-1.5"
            >
              <BellRing className="w-4 h-4 text-emerald-400" />
              <span>Enable Push</span>
            </button>
            <button
              onClick={handleOpenAdd}
              className="px-5 py-2.5 rounded-2xl bg-neon-btn text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/20"
            >
              <Plus className="w-4 h-4" />
              <span>New Reminder</span>
            </button>
          </div>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{notice}</span>
        </div>
      )}

      {/* Main Reminders List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <p className="text-xs text-zinc-500 py-10 col-span-full text-center">Loading reminders...</p>
        ) : reminders.length === 0 ? (
          <div className="col-span-full text-center py-12 glass-panel rounded-3xl p-8 border border-zinc-800">
            <Bell className="w-10 h-10 text-zinc-600 mx-auto mb-2" />
            <p className="text-sm font-bold text-white">No active reminders yet</p>
            <p className="text-xs text-zinc-500 mt-1">Tap "New Reminder" or pick from popular presets below!</p>
          </div>
        ) : (
          reminders.map((r) => (
            <div
              key={r.id}
              className={`glass-panel rounded-3xl p-5 border transition-all flex flex-col justify-between ${
                r.completed_today
                  ? 'border-emerald-500/40 bg-emerald-500/5'
                  : 'border-zinc-800'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleComplete(r.id)}
                      className={`w-6 h-6 rounded-xl flex items-center justify-center transition-all ${
                        r.completed_today
                          ? 'bg-emerald-500 text-black shadow-md'
                          : 'border border-zinc-600 hover:border-emerald-400'
                      }`}
                    >
                      {r.completed_today && <Check className="w-4 h-4 stroke-[3]" />}
                    </button>
                    <div>
                      <h4 className={`text-sm font-bold ${r.completed_today ? 'text-zinc-400 line-through' : 'text-white'}`}>
                        {r.title}
                      </h4>
                    </div>
                  </div>

                  <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-lg shrink-0">
                    {r.time}
                  </span>
                </div>

                {r.description && (
                  <p className="text-xs text-zinc-400 mt-1 pl-8 leading-relaxed">
                    {r.description}
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-zinc-800/60 flex items-center justify-between text-[11px] text-zinc-500">
                <span className="capitalize font-medium">Repeats: {r.repeat_frequency}</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenEdit(r)}
                    className="p-1 rounded text-zinc-400 hover:text-white"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(r.id)}
                    className="p-1 rounded text-zinc-400 hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Suggested Fitness Presets */}
      <div className="glass-panel rounded-3xl p-6 border border-zinc-800">
        <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>Recommended Fitness Habit Presets</span>
        </h3>
        <p className="text-xs text-zinc-400 mb-4">
          Tap any preset to automatically configure a daily reminder.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {presets.map((p, idx) => (
            <div
              key={idx}
              onClick={() => {
                setTitle(p.title);
                setDescription(p.desc);
                setTime(p.time);
                setRepeat(p.rep as any);
                setEditingId(null);
                setModalOpen(true);
              }}
              className="p-3.5 rounded-2xl bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800 hover:border-emerald-500/40 cursor-pointer transition-all flex items-center justify-between group"
            >
              <div>
                <p className="text-xs font-bold text-white group-hover:text-emerald-400 transition-colors">
                  {p.title}
                </p>
                <p className="text-[10px] text-zinc-400 mt-0.5">{p.desc}</p>
              </div>
              <span className="text-[10px] font-mono text-zinc-500 bg-zinc-800 px-2 py-1 rounded-lg shrink-0">
                {p.time}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-md glass-panel rounded-3xl border border-zinc-800 p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-white">
              {editingId ? 'Edit Reminder' : 'Create New Reminder'}
            </h3>

            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1">Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Creatine 5g"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1">Description (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Drink with 300ml juice"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1">Time</label>
                  <input
                    type="time"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1">Frequency</label>
                  <select
                    value={repeat}
                    onChange={(e) => setRepeat(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                  >
                    <option value="daily">Every Day</option>
                    <option value="weekdays">Selected Weekdays</option>
                    <option value="weekly">Weekly</option>
                    <option value="custom">Custom Schedule</option>
                    <option value="once">One-Time Only</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-neon-btn text-xs font-bold shadow-md"
                >
                  Save Reminder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

