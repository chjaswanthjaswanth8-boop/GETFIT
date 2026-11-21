import React from 'react';
import {
  LayoutDashboard,
  UtensilsCrossed,
  Footprints,
  Droplet,
  Dumbbell,
  ScanEye,
  GitCompare,
  BellRing,
  Bot,
  BarChart3,
  Settings,
  LogOut
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface SidebarProps {
  activePage: string;
  onNavigate: (page: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activePage, onNavigate }) => {
  const { logout, user } = useAuth();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'food', label: 'Food & Nutrition', icon: UtensilsCrossed, badge: 'AI' },
    { id: 'steps', label: 'Step Counter', icon: Footprints },
    { id: 'water', label: 'Water Tracker', icon: Droplet },
    { id: 'workouts', label: 'Workout Split', icon: Dumbbell },
    { id: 'body', label: 'Body Analyzer', icon: ScanEye, badge: 'AI' },
    { id: 'comparison', label: 'Progress Compare', icon: GitCompare },
    { id: 'reminders', label: 'Reminders & Habits', icon: BellRing },
    { id: 'assistant', label: 'Fitness Assistant', icon: Bot, badge: 'Live' },
    { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="hidden md:flex flex-col w-64 glass-panel border-r border-zinc-800/80 p-4 shrink-0 min-h-[calc(100vh-65px)] select-none">
      {/* Navigation List */}
      <div className="space-y-1.5 flex-1">
        <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
          Core Engine
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all ${
                isActive
                  ? 'bg-emerald-500 text-black shadow-[0_0_20px_rgba(34,197,94,0.4)] font-extrabold'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-black' : 'text-zinc-400'}`} />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span
                  className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${
                    isActive
                      ? 'bg-black/20 text-black'
                      : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* User Status Card & Logout */}
      <div className="pt-4 border-t border-zinc-800/80 mt-4 space-y-2">
        {user && (
          <div className="p-3 rounded-2xl bg-zinc-900/60 border border-zinc-800/60 flex items-center gap-2.5">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate">{user.email}</p>
              <p className="text-[10px] text-emerald-400 capitalize font-medium">{user.goal.replace('_', ' ')}</p>
            </div>
          </div>
        )}

        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};

