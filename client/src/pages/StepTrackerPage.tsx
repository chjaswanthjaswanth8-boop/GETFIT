import React, { useState, useEffect } from 'react';
import { Footprints, Flame, Navigation, Target, Plus, Smartphone, Activity } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { api } from '../services/api';
import { StatRing } from '../components/StatRing';

export const StepTrackerPage: React.FC = () => {
  const [stepsData, setStepsData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [sensorActive, setSensorActive] = useState<boolean>(false);
  const [sensorStatus, setSensorStatus] = useState<string>('Inactive');
  const [manualInput, setManualInput] = useState<string>('');
  const [targetInput, setTargetInput] = useState<string>('10000');

  const fetchSteps = async () => {
    try {
      setLoading(true);
      const res = await api.getSteps();
      setStepsData(res);
      if (res && res.today) {
        setTargetInput(res.today.target_steps?.toString() || '10000');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSteps();
  }, []);

  // Web Pedometer DeviceMotion Sensor for supported hardware
  useEffect(() => {
    let lastMagnitude = 0;
    let threshold = 12.5; // Acceleration threshold for step detection
    let stepCooldown = false;

    const handleMotion = (event: DeviceMotionEvent) => {
      if (!sensorActive || !event.accelerationIncludingGravity) return;
      const { x, y, z } = event.accelerationIncludingGravity;
      if (x === null || y === null || z === null) return;

      const magnitude = Math.sqrt(x * x + y * y + z * z);
      const delta = Math.abs(magnitude - lastMagnitude);
      lastMagnitude = magnitude;

      if (delta > threshold && !stepCooldown) {
        stepCooldown = true;
        handleQuickAddSteps(1);
        setTimeout(() => {
          stepCooldown = false;
        }, 320); // typical human cadence max ~3 steps/sec
      }
    };

    if (sensorActive) {
      if (typeof (DeviceMotionEvent as any).requestPermission === 'function') {
        (DeviceMotionEvent as any).requestPermission().then((permissionState: string) => {
          if (permissionState === 'granted') {
            window.addEventListener('devicemotion', handleMotion);
            setSensorStatus('Live Pedometer Active (Tracking)');
          } else {
            setSensorStatus('Permission Denied (Use Manual Entry)');
            setSensorActive(false);
          }
        }).catch(() => {
          setSensorStatus('Sensor Not Available (Use Manual Entry)');
          setSensorActive(false);
        });
      } else if ('DeviceMotionEvent' in window) {
        window.addEventListener('devicemotion', handleMotion);
        setSensorStatus('Live Accelerometer Active');
      } else {
        setSensorStatus('Hardware Sensor Not Supported in this browser');
        setSensorActive(false);
      }
    }

    return () => {
      window.removeEventListener('devicemotion', handleMotion);
    };
  }, [sensorActive]);

  const handleQuickAddSteps = async (delta: number) => {
    try {
      const res = await api.updateSteps({ delta });
      setStepsData((prev: any) => ({
        ...prev,
        today: res.steps
      }));
    } catch (e) {
      console.error(e);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseInt(manualInput, 10);
    if (isNaN(val) || val <= 0) return;
    await handleQuickAddSteps(val);
    setManualInput('');
  };

  const handleUpdateTarget = async () => {
    const val = parseInt(targetInput, 10);
    if (isNaN(val) || val <= 0) return;
    try {
      await api.updateStepTarget(val);
      fetchSteps();
    } catch (e) {
      console.error(e);
    }
  };

  const today = stepsData?.today || { steps_count: 0, target_steps: 10000, distance_km: 0, calories_burned: 0 };
  const history = stepsData?.history || [];
  const pct = Math.min(100, Math.round((today.steps_count / (today.target_steps || 10000)) * 100));

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              Active Ambulation
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white font-display mt-1">
              Daily Step Counter & Cardio Engine
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Track real daily ambulation with mobile motion sensors, smart cadence calculation, and manual entry fallback.
            </p>
          </div>

          {/* Sensor Toggle */}
          <div className="flex items-center gap-3 bg-zinc-900/80 p-3 rounded-2xl border border-zinc-800">
            <Smartphone className="w-5 h-5 text-emerald-400" />
            <div>
              <p className="text-xs font-bold text-white">Device Pedometer</p>
              <p className="text-[10px] text-zinc-400">{sensorStatus}</p>
            </div>
            <button
              onClick={() => setSensorActive(!sensorActive)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                sensorActive
                  ? 'bg-emerald-500 text-black shadow-md'
                  : 'bg-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              {sensorActive ? 'Enabled' : 'Enable'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Main Progress Ring Card */}
        <div className="glass-panel rounded-3xl p-6 border border-zinc-800 flex flex-col items-center text-center justify-center">
          <StatRing
            percentage={pct}
            size={180}
            strokeWidth={14}
            value={today.steps_count.toLocaleString()}
            subValue="Steps"
            color="#22c55e"
          />

          <div className="mt-6 flex items-center justify-between w-full px-4 text-xs">
            <div>
              <p className="text-zinc-500 font-semibold uppercase text-[10px]">Target</p>
              <p className="font-bold text-white">{today.target_steps?.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-zinc-500 font-semibold uppercase text-[10px]">Remaining</p>
              <p className="font-bold text-emerald-400">{Math.max(0, today.target_steps - today.steps_count).toLocaleString()}</p>
            </div>
            <div>
              <p className="text-zinc-500 font-semibold uppercase text-[10px]">Completion</p>
              <p className="font-bold text-white">{pct}%</p>
            </div>
          </div>
        </div>

        {/* Distance & Burn Metrics */}
        <div className="space-y-4">
          <div className="glass-panel rounded-3xl p-5 border border-zinc-800 flex items-center gap-4">
            <div className="p-3.5 rounded-2xl bg-blue-500/10 text-blue-400 border border-blue-500/30">
              <Navigation className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Estimated Distance</span>
              <p className="text-2xl font-black text-white">{today.distance_km} <span className="text-xs font-bold text-zinc-400">km</span></p>
              <p className="text-[11px] text-zinc-500 mt-0.5">Based on 0.78m stride average</p>
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-5 border border-zinc-800 flex items-center gap-4">
            <div className="p-3.5 rounded-2xl bg-orange-500/10 text-orange-400 border border-orange-500/30">
              <Flame className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Active Caloric Burn</span>
              <p className="text-2xl font-black text-white">{today.calories_burned} <span className="text-xs font-bold text-zinc-400">kcal</span></p>
              <p className="text-[11px] text-zinc-500 mt-0.5">Aerobic energy expenditure</p>
            </div>
          </div>

          {/* Quick Target Changer */}
          <div className="glass-panel rounded-3xl p-5 border border-zinc-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Target className="w-4 h-4 text-emerald-400" /> Change Daily Goal
              </span>
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
              />
              <button
                onClick={handleUpdateTarget}
                className="px-4 py-2 rounded-xl bg-emerald-500 text-black font-bold text-xs shrink-0"
              >
                Set
              </button>
            </div>
          </div>
        </div>

        {/* Manual Quick Add Fallback */}
        <div className="glass-panel rounded-3xl p-6 border border-zinc-800 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
              <Plus className="w-5 h-5 text-emerald-400" />
              <span>Manual Step Entry</span>
            </h3>
            <p className="text-xs text-zinc-400 mb-4">
              Add steps logged from a treadmill, smartwatch, or outdoor walk.
            </p>

            {/* Quick Pills */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              {[500, 1000, 2500, 5000].map((amt) => (
                <button
                  key={amt}
                  onClick={() => handleQuickAddSteps(amt)}
                  className="py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-emerald-400 transition-all active:scale-95"
                >
                  +{amt.toLocaleString()}
                </button>
              ))}
            </div>

            {/* Custom Input */}
            <form onSubmit={handleManualSubmit} className="space-y-2">
              <label className="block text-[11px] font-bold text-zinc-400 uppercase">Custom Amount</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="e.g. 3200"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-neon-btn text-xs font-bold shrink-0"
                >
                  Add
                </button>
              </div>
            </form>
          </div>

          <p className="text-[10px] text-zinc-500 mt-4 pt-3 border-t border-zinc-800/80">
            For native Android & iOS mobile sensor acceleration, Capacitor pedometer bridges will automatically synchronize hardware steps.
          </p>
        </div>
      </div>

      {/* Step History Chart */}
      <div className="glass-panel rounded-3xl p-6 border border-zinc-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Trend History</span>
            <h3 className="text-base font-black text-white">Daily Steps Trajectory</h3>
          </div>
          <Activity className="w-5 h-5 text-emerald-400" />
        </div>

        <div className="h-64 w-full">
          {history.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={history}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" stroke="#71717a" textAnchor="end" tick={{ fontSize: 10 }} />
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
                <Bar dataKey="steps_count" fill="#22c55e" radius={[6, 6, 0, 0]} name="Steps Count" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-zinc-500">
              No historical step logs recorded yet. Add steps today to start seeing charts!
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

