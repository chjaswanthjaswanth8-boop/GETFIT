import React from 'react';
import { Dumbbell, Sparkles, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { NotificationDropdown } from './NotificationDropdown';

interface NavbarProps {
  activePage: string;
  onNavigate: (page: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activePage, onNavigate }) => {
  const { user } = useAuth();

  const getPageTitle = (page: string) => {
    switch (page) {
      case 'dashboard': return 'Command Center';
      case 'food': return 'AI Food & Nutrition';
      case 'steps': return 'Daily Step Counter';
      case 'water': return 'Smart Water Intake';
      case 'workouts': return 'Workout Management';
      case 'body': return 'AI Body Progress';
      case 'comparison': return 'Progress Comparison';
      case 'reminders': return 'Reminders & Habits';
      case 'assistant': return 'AI Fitness Assistant';
      case 'analytics': return 'Reports & Analytics';
      case 'settings': return 'System Settings';
      default: return 'GETFIT Dashboard';
    }
  };

  return (
    <header className="sticky top-0 z-30 w-full glass-panel border-b border-zinc-800/80 px-4 lg:px-8 py-3.5 flex items-center justify-between">
      {/* Brand & Mobile Hamburger */}
      <div className="flex items-center gap-3">
        <div
          onClick={() => onNavigate('dashboard')}
          className="flex items-center gap-2.5 cursor-pointer group select-none"
        >
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-emerald-500 to-green-400 flex items-center justify-center text-black shadow-[0_0_15px_rgba(34,197,94,0.4)] group-hover:scale-105 transition-transform">
            <Dumbbell className="w-5 h-5 font-black" />
          </div>
          <div>
            <span className="text-xl font-black tracking-tight text-white flex items-center gap-1 font-display">
              GET<span className="text-emerald-400">FIT</span>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 font-bold px-1.5 py-0.5 rounded ml-1 border border-emerald-500/30">AI</span>
            </span>
            <p className="text-[9px] text-zinc-400 hidden sm:block -mt-1 font-medium tracking-wider">
              Track • Fuel • Conquer
            </p>
          </div>
        </div>

        {/* Separator & Active Page Title */}
        <div className="hidden md:flex items-center gap-2 pl-4 border-l border-zinc-800 text-sm">
          <span className="text-zinc-500 font-medium">/</span>
          <span className="text-zinc-200 font-bold">{getPageTitle(activePage)}</span>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {/* Quick AI Ask Pill */}
        <button
          onClick={() => onNavigate('assistant')}
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-bold transition-all shadow-[0_0_12px_rgba(34,197,94,0.15)]"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Ask AI Coach</span>
        </button>

        {/* Notification Bell */}
        <NotificationDropdown />

        {/* User Profile Pill */}
        {user && (
          <button
            onClick={() => onNavigate('settings')}
            className="flex items-center gap-2 p-1.5 pr-3 rounded-2xl bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800 transition-all group"
          >
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="w-7 h-7 rounded-xl object-cover border border-emerald-500/40"
              />
            ) : (
              <div className="w-7 h-7 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center font-bold text-xs">
                {user.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="text-left hidden lg:block">
              <p className="text-xs font-bold text-white group-hover:text-emerald-400 transition-colors leading-tight">
                {user.name.split(' ')[0]}
              </p>
              <p className="text-[10px] text-zinc-400 capitalize">
                {user.goal.replace('_', ' ')}
              </p>
            </div>
          </button>
        )}
      </div>
    </header>
  );
};

