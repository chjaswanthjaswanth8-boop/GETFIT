import React, { useState, useEffect } from 'react';
import { Droplet, Plus, RotateCcw, Bell, Check, Clock, AlertTriangle, ShieldCheck } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { api } from '../services/api';
import { WaterCupAnimation } from '../components/WaterCupAnimation';

export const WaterTrackerPage: React.FC = () => {
  const [waterData, setWaterData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [customMl, setCustomMl] = useState<string>('');
  const [targetInput, setTargetInput] = useState<string>('3500');
  const [reminderTimes, setReminderTimes] = useState<string[]>(['10:00', '12:30', '15:30', '18:30', '20:30']);
  const [remindersEnabled, setRemindersEnabled] = useState<boolean>(true);
  const [notice, setNotice] = useState<string>('');

  const fetchWater = async () => {
    try {
      setLoading(true);
      const res = await api.getWater();
      setWaterData(res);
      if (res && res.target_ml) {
        setTargetInput(res.target_ml.toString());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWater();
  }, []);

  const handleAddWater = async (ml: number) => {
    try {
      await api.addWater(ml);
      setNotice(`Added +${ml}ml of water! Stay hydrated. 💧`);
      setTimeout(() => setNotice(''), 3000);
      fetchWater();
    } catch (e) {
      console.error(e);
    }
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseInt(customMl, 10);
    if (isNaN(val) || val <= 0) return;
    await handleAddWater(val);
    setCustomMl('');
  };

  const handleReset = async () => {
    if (!window.confirm("Reset today's water intake logs?")) return;
    try {
      await api.resetWater();
      fetchWater();
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateTarget = async () => {
    const val = parseInt(targetInput, 10);
    if (isNaN(val) || val < 1000 || val > 7000) {
      alert('Please enter a healthy daily target between 1000ml and 7000ml.');
      return;
    }
    try {
      await api.updateWaterTarget(val);
      setNotice(`Daily hydration target set to ${val}ml!`);
      setTimeout(() => setNotice(''), 3000);
      fetchWater();
    } catch (e) {
      console.error(e);
    }
  };

  const handleTestNotification = () => {
    if ('Notification' in window) {
      Notification.requestPermission().then((permission) => {
        if (permission === 'granted') {
          new Notification('GETFIT Hydration Alert 💧', {
            body: 'Time to drink water! You still have hydration remaining for your target.',
            icon: '/default-bg.jpg'
          });
          setNotice('Browser notification triggered successfully!');
        } else {
          alert('Notification permission was blocked in browser settings.');
        }
      });
    } else {
      alert('Notifications are not supported in this browser.');
    }
  };

  const totalMl = waterData?.total_ml || 0;
  const targetMl = waterData?.target_ml || 3500;
  const remainingMl = Math.max(0, targetMl - totalMl);
  const percentage = Math.min(100, Math.round((totalMl / targetMl) * 100));
  const glasses = Math.round(totalMl / 250);
  const weekly = waterData?.weekly || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
              Cellular Hydration
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white font-display mt-1">
              Smart Water Intake Tracker & Reminders
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Maintain optimal performance, joint lubrication, and nutrient absorption with visual volume tracking and smart reminders.
            </p>
          </div>

          <button
            onClick={handleReset}
            className="self-start sm:self-center px-3.5 py-2 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-400 hover:text-red-400 transition-colors flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Today</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-bold flex items-center gap-2">
          <Check className="w-4 h-4 text-cyan-400" />
          <span>{notice}</span>
        </div>
      )}

      {/* Main Grid: Animated Visual on Left, Controls & Reminders on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Interactive Water Container */}
        <div className="glass-panel rounded-3xl p-6 border border-zinc-800 flex flex-col items-center justify-center text-center">
          <WaterCupAnimation
            currentMl={totalMl}
            targetMl={targetMl}
            percentage={percentage}
            onQuickAdd={handleAddWater}
          />

          <div className="mt-6 grid grid-cols-3 gap-3 w-full border-t border-zinc-800/80 pt-4 text-xs">
            <div>
              <p className="text-[10px] uppercase font-bold text-zinc-500">Target</p>
              <p className="font-extrabold text-white">{(targetMl / 1000).toFixed(1)} L</p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-zinc-500">Remaining</p>
              <p className="font-extrabold text-cyan-400">{(remainingMl / 1000).toFixed(2)} L</p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-zinc-500">Glasses</p>
              <p className="font-extrabold text-white">{glasses} (250ml)</p>
            </div>
          </div>
        </div>

        {/* Center: Quick Add & Custom Volume */}
        <div className="space-y-6">
          <div className="glass-panel rounded-3xl p-6 border border-zinc-800">
            <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
              <Plus className="w-5 h-5 text-cyan-400" />
              <span>Log Water Consumed</span>
            </h3>
            <p className="text-xs text-zinc-400 mb-4">
              Tap a preset or type an exact volume after every drink.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
              {[100, 250, 500, 750].map((ml) => (
                <button
                  key={ml}
                  onClick={() => handleAddWater(ml)}
                  className="py-3 rounded-2xl bg-cyan-950/60 hover:bg-cyan-900 border border-cyan-500/30 text-cyan-300 font-black text-sm transition-all active:scale-95"
                >
                  +{ml}ml
                </button>
              ))}
            </div>

            <form onSubmit={handleCustomSubmit} className="space-y-2">
              <label className="block text-[11px] font-bold text-zinc-400 uppercase">
                Custom Quantity (ml)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="e.g. 400"
                  value={customMl}
                  onChange={(e) => setCustomMl(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-sm text-white"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs shrink-0 shadow-lg shadow-cyan-500/20"
                >
                  Log
                </button>
              </div>
            </form>
          </div>

          {/* Change Daily Target Card */}
          <div className="glass-panel rounded-3xl p-6 border border-zinc-800">
            <h3 className="text-sm font-bold text-white mb-1">Set Daily Water Target</h3>
            <p className="text-xs text-zinc-400 mb-3">Recommended: 3000ml – 4500ml for active individuals.</p>
            <div className="flex gap-2">
              <input
                type="number"
                step="250"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
              />
              <button
                onClick={handleUpdateTarget}
                className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs shrink-0"
              >
                Update
              </button>
            </div>
          </div>
        </div>

        {/* Right: Smart Reminders Config & Medical Guidance */}
        <div className="space-y-6">
          <div className="glass-panel rounded-3xl p-6 border border-zinc-800">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-bold text-white">Smart Hydration Schedule</h3>
              </div>
              <input
                type="checkbox"
                checked={remindersEnabled}
                onChange={(e) => setRemindersEnabled(e.target.checked)}
                className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
              />
            </div>

            <p className="text-xs text-zinc-400 mb-3">
              Automated reminders trigger across your workday if you are falling behind your schedule:
            </p>

            <div className="space-y-2">
              {reminderTimes.map((t, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl bg-zinc-900/70 border border-zinc-800 flex items-center justify-between text-xs"
                >
                  <span className="flex items-center gap-2 text-zinc-300 font-mono">
                    <Clock className="w-3.5 h-3.5 text-cyan-400" /> {t}
                  </span>
                  <span className="text-[10px] text-zinc-500 font-medium">Hydration Interval</span>
                </div>
              ))}
            </div>

            <button
              onClick={handleTestNotification}
              className="w-full mt-4 py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs text-cyan-400 font-semibold transition-colors"
            >
              Test Browser Hydration Alert
            </button>
          </div>

          {/* Medical Guidance Note */}
          <div className="p-4 rounded-3xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200/90 leading-relaxed">
            <div className="flex items-center gap-2 font-bold mb-1 text-amber-300">
              <ShieldCheck className="w-4 h-4" /> Healthy Hydration Guidelines
            </div>
            Drink steadily throughout the day rather than chugging large amounts at once. Do not force water intake beyond natural thirst or medical directives.
          </div>
        </div>
      </div>

      {/* Weekly History Chart */}
      <div className="glass-panel rounded-3xl p-6 border border-zinc-800">
        <h3 className="text-base font-bold text-white mb-2">7-Day Hydration Consistency</h3>
        <div className="h-56 w-full">
          {weekly.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekly}>
                <XAxis dataKey="date" stroke="#71717a" tick={{ fontSize: 10 }} />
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
                <Bar dataKey="total_ml" fill="#06b6d4" radius={[6, 6, 0, 0]} name="Water Consumed (ml)" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-zinc-500">
              No weekly water logs recorded yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

