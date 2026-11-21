import React, { useState } from 'react';
import {
  Settings,
  Image,
  User,
  Target,
  Bell,
  Sparkles,
  Download,
  Trash2,
  Check,
  Upload,
  RotateCcw,
  ShieldAlert,
  Key
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export const SettingsPage: React.FC = () => {
  const { user, updateUser, backgroundImage, setBackgroundImage, logout } = useAuth();

  // Profile fields
  const [name, setName] = useState(user?.name || '');
  const [age, setAge] = useState(user?.age?.toString() || '25');
  const [height, setHeight] = useState(user?.height?.toString() || '175');
  const [weight, setWeight] = useState(user?.weight?.toString() || '75');
  const [gender, setGender] = useState(user?.gender || 'male');
  const [goal, setGoal] = useState<any>(user?.goal || 'muscle_gain');

  // Targets
  const [targetCalories, setTargetCalories] = useState(user?.target_calories?.toString() || '2300');
  const [targetProtein, setTargetProtein] = useState(user?.target_protein?.toString() || '150');
  const [targetCarbs, setTargetCarbs] = useState(user?.target_carbs?.toString() || '260');
  const [targetFat, setTargetFat] = useState(user?.target_fat?.toString() || '65');
  const [targetSteps, setTargetSteps] = useState(user?.target_steps?.toString() || '10000');
  const [targetWater, setTargetWater] = useState(user?.target_water?.toString() || '3500');

  // Background
  const [bgFile, setBgFile] = useState<File | null>(null);
  const [bgPreview, setBgPreview] = useState<string>('');
  const [uploadingBg, setUploadingBg] = useState<boolean>(false);

  // Avatar
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState<boolean>(false);

  // AI Key
  const [customApiKey, setCustomApiKey] = useState(() => localStorage.getItem('getfit_custom_api_key') || '');

  // Notifications
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(Boolean(user?.notifications_enabled));

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await api.updateProfile({
        name,
        age: parseInt(age),
        height: parseFloat(height),
        weight: parseFloat(weight),
        gender,
        goal,
        target_calories: parseInt(targetCalories),
        target_protein: parseInt(targetProtein),
        target_carbs: parseInt(targetCarbs),
        target_fat: parseInt(targetFat),
        target_steps: parseInt(targetSteps),
        target_water: parseInt(targetWater),
        notifications_enabled: notificationsEnabled ? 1 : 0
      });

      updateUser(res.user);
      setNotice('Profile and target metrics updated successfully! ✅');
      setTimeout(() => setNotice(''), 3000);
    } catch (err: any) {
      alert('Failed to update settings: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleBgChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setBgFile(selected);
      setBgPreview(URL.createObjectURL(selected));
    }
  };

  const handleUploadBackground = async () => {
    if (!bgFile) return;
    try {
      setUploadingBg(true);
      const formData = new FormData();
      formData.append('background', bgFile);

      const res = await api.uploadBackground(formData);
      setBackgroundImage(res.background_image);
      updateUser({ background_image: res.background_image });
      setNotice('Global background image updated across all pages! 🖼️');
      setTimeout(() => setNotice(''), 3000);
      setBgFile(null);
      setBgPreview('');
    } catch (err: any) {
      alert('Background upload failed: ' + err.message);
    } finally {
      setUploadingBg(false);
    }
  };

  const handleResetDefaultBg = () => {
    const defaultBg = '/default-bg.jpg';
    setBackgroundImage(defaultBg);
    updateUser({ background_image: defaultBg });
    setNotice('Background reset to initial fitness barbell theme.');
    setTimeout(() => setNotice(''), 3000);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];

    try {
      setUploadingAvatar(true);
      const formData = new FormData();
      formData.append('avatar', file);

      const res = await api.uploadAvatar(formData);
      updateUser({ avatar: res.avatar });
      setNotice('Avatar photo updated successfully!');
      setTimeout(() => setNotice(''), 3000);
    } catch (err: any) {
      alert('Avatar upload failed: ' + err.message);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveApiKey = () => {
    if (customApiKey.trim()) {
      localStorage.setItem('getfit_custom_api_key', customApiKey.trim());
      setNotice('Custom Gemini API Key saved locally!');
    } else {
      localStorage.removeItem('getfit_custom_api_key');
      setNotice('Custom API Key cleared; using default configuration.');
    }
    setTimeout(() => setNotice(''), 3000);
  };

  const handleExportData = () => {
    window.open('/api/auth/export-data', '_blank');
  };

  const handleDeleteAccount = async () => {
    if (window.confirm("ARE YOU SURE? This will permanently delete your account and all associated fitness logs, meals, workouts, and progress photographs.")) {
      try {
        await api.deleteAccount();
        logout();
      } catch (err: any) {
        alert('Delete failed: ' + err.message);
      }
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800">
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
          Platform Configuration
        </span>
        <h2 className="text-2xl sm:text-3xl font-black text-white font-display mt-1">
          Settings & Customization
        </h2>
        <p className="text-xs text-zinc-400 mt-1">
          Personalize your fitness background wallpaper, adjust metabolic targets, manage authentication security, and export data.
        </p>
      </div>

      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{notice}</span>
        </div>
      )}

      {/* 1. Global Background Wallpaper Section (Very Important Requirement) */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <Image className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="text-base font-bold text-white">Full-Platform Background Wallpaper</h3>
              <p className="text-xs text-zinc-400">
                Upload your custom fitness photograph. It appears consistently across EVERY PAGE with dark translucent readability overlay.
              </p>
            </div>
          </div>

          <button
            onClick={handleResetDefaultBg}
            className="px-3.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-400 hover:text-white flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Default Barbell</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          {/* Current Wallpaper Preview */}
          <div className="relative h-48 rounded-2xl overflow-hidden border border-zinc-800 bg-black">
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url('${bgPreview || backgroundImage}')` }}
            />
            <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center text-center p-4">
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-black/60 px-2.5 py-1 rounded-full border border-emerald-500/30 mb-1">
                Active Wallpaper Preview
              </span>
              <p className="text-xs text-zinc-200">
                Readability test: Cards and text stay crisp with graded dark overlay
              </p>
            </div>
          </div>

          {/* Upload Controls */}
          <div className="space-y-3">
            <label className="block text-xs font-bold text-zinc-300 uppercase">
              Upload New Fitness Background Image
            </label>
            <div className="flex gap-2">
              <input
                type="file"
                accept="image/*"
                onChange={handleBgChange}
                className="w-full text-xs text-zinc-400 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-zinc-800 file:text-zinc-200 hover:file:bg-zinc-700 cursor-pointer"
              />
              <button
                onClick={handleUploadBackground}
                disabled={!bgFile || uploadingBg}
                className="px-4 py-2 rounded-xl bg-neon-btn text-xs font-bold shrink-0 disabled:opacity-40"
              >
                {uploadingBg ? 'Applying...' : 'Apply Wallpaper'}
              </button>
            </div>
            <p className="text-[11px] text-zinc-500 leading-relaxed">
              Preference is securely stored in your user profile and remains active after logging out and logging back in.
            </p>
          </div>
        </div>
      </div>

      {/* 2. User Profile & Physical Metrics */}
      <form onSubmit={handleProfileSave} className="space-y-6">
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
            <div className="flex items-center gap-2.5">
              <User className="w-5 h-5 text-emerald-400" />
              <div>
                <h3 className="text-base font-bold text-white">Athlete Profile & Goals</h3>
                <p className="text-xs text-zinc-400">Manage identity, body parameters, and target goal.</p>
              </div>
            </div>

            {/* Profile Avatar Upload */}
            <div className="flex items-center gap-2">
              <label className="cursor-pointer text-xs font-bold text-emerald-400 hover:underline flex items-center gap-1">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingAvatar ? 'Uploading...' : 'Change Avatar'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1">Age</label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1">Height (cm)</label>
              <input
                type="number"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1">Current Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-emerald-400 font-extrabold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1">Fitness Goal</label>
              <select
                value={goal}
                onChange={(e) => setGoal(e.target.value as any)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-emerald-400 font-bold"
              >
                <option value="muscle_gain">Muscle Gain (Hypertrophy)</option>
                <option value="weight_loss">Weight Loss (Caloric Deficit)</option>
                <option value="fat_loss">Fat Loss (Lean Conditioning)</option>
                <option value="weight_maintenance">Weight Maintenance</option>
                <option value="general_fitness">General Fitness & Endurance</option>
              </select>
            </div>
          </div>
        </div>

        {/* 3. Daily Nutrition & Activity Targets */}
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-800">
            <Target className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="text-base font-bold text-white">Daily Targets & Macro Splits</h3>
              <p className="text-xs text-zinc-400">Calibrated to power your training sessions and recovery.</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-orange-400 uppercase mb-1">Calories (kcal)</label>
              <input
                type="number"
                value={targetCalories}
                onChange={(e) => setTargetCalories(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-black text-white"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-emerald-400 uppercase mb-1">Protein (g)</label>
              <input
                type="number"
                value={targetProtein}
                onChange={(e) => setTargetProtein(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-black text-white"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-blue-400 uppercase mb-1">Carbs (g)</label>
              <input
                type="number"
                value={targetCarbs}
                onChange={(e) => setTargetCarbs(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-black text-white"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-amber-400 uppercase mb-1">Fat (g)</label>
              <input
                type="number"
                value={targetFat}
                onChange={(e) => setTargetFat(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-black text-white"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-emerald-400 uppercase mb-1">Steps Target</label>
              <input
                type="number"
                value={targetSteps}
                onChange={(e) => setTargetSteps(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-black text-white"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-cyan-400 uppercase mb-1">Water Target (ml)</label>
              <input
                type="number"
                value={targetWater}
                onChange={(e) => setTargetWater(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-black text-white"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-neon-btn text-xs font-bold disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save All Profile & Targets'}
            </button>
          </div>
        </div>
      </form>

      {/* 4. AI & Cloud Settings */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-800">
          <Key className="w-5 h-5 text-emerald-400" />
          <div>
            <h3 className="text-base font-bold text-white">Google Gemini AI Engine Configuration</h3>
            <p className="text-xs text-zinc-400">
              Configure your Google Gemini API key for live computer vision food recognition and multimodal physique comparison.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <label className="block text-xs font-bold text-zinc-300 uppercase">
            Custom GEMINI_API_KEY (Optional Override)
          </label>
          <div className="flex gap-2">
            <input
              type="password"
              placeholder="AIzaSy..."
              value={customApiKey}
              onChange={(e) => setCustomApiKey(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white font-mono"
            />
            <button
              onClick={handleSaveApiKey}
              className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-white shrink-0"
            >
              Save Key
            </button>
          </div>
          <p className="text-[11px] text-zinc-500">
            If left blank, GETFIT uses the server environment <code className="text-emerald-400">GEMINI_API_KEY</code> from <code className="text-emerald-400">.env</code>, or safe structured heuristics when offline.
          </p>
        </div>
      </div>

      {/* 5. Data Privacy & Account Zone */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-800">
          <ShieldAlert className="w-5 h-5 text-red-400" />
          <div>
            <h3 className="text-base font-bold text-white">Data Portability & Account Deletion</h3>
            <p className="text-xs text-zinc-400">Export your complete fitness log or wipe your data securely.</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-zinc-200">Export Complete Fitness Record</p>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Download all nutrition logs, step trends, workout splits, hydration history, and body progress in standardized JSON.
            </p>
          </div>

          <button
            onClick={handleExportData}
            className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-emerald-400 flex items-center gap-1.5 shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Export Data (JSON)</span>
          </button>
        </div>

        <div className="pt-4 border-t border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-red-400">Danger Zone: Delete Account</p>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Permanently purges your account and all associated fitness records from the database.
            </p>
          </div>

          <button
            onClick={handleDeleteAccount}
            className="px-4 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-xs font-bold text-red-400 flex items-center gap-1.5 shrink-0"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete Account</span>
          </button>
        </div>
      </div>
    </div>
  );
};

