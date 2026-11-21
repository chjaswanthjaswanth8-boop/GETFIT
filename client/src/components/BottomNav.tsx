import React, { useState } from 'react';
import {
  LayoutDashboard,
  UtensilsCrossed,
  Footprints,
  Dumbbell,
  Grid,
  X,
  Droplet,
  ScanEye,
  GitCompare,
  BellRing,
  Bot,
  BarChart3,
  Settings,
  LogOut
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface BottomNavProps {
  activePage: string;
  onNavigate: (page: string) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activePage, onNavigate }) => {
  const [sheetOpen, setSheetOpen] = useState(false);
  const { logout } = useAuth();

  const primaryItems = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'food', label: 'Food AI', icon: UtensilsCrossed },
    { id: 'steps', label: 'Steps', icon: Footprints },
    { id: 'workouts', label: 'Workout', icon: Dumbbell },
  ];

  const secondaryItems = [
    { id: 'water', label: 'Water Tracker', icon: Droplet },
    { id: 'body', label: 'Body Analyzer', icon: ScanEye },
    { id: 'comparison', label: 'Photo Compare', icon: GitCompare },
    { id: 'reminders', label: 'Reminders & Habits', icon: BellRing },
    { id: 'assistant', label: 'AI Coach Chat', icon: Bot },
    { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleSelect = (pageId: string) => {
    onNavigate(pageId);
    setSheetOpen(false);
  };

  return (
    <>
      {/* Mobile Drawer Popup for additional pages */}
      {sheetOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex flex-col justify-end bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div
            className="flex-1"
            onClick={() => setSheetOpen(false)}
          />
          <div className="glass-panel border-t border-zinc-800 rounded-t-3xl p-6 shadow-2xl max-h-[80vh] overflow-y-auto animate-in slide-in-from-bottom duration-300">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">All GETFIT Features</h3>
              <button
                onClick={() => setSheetOpen(false)}
                className="p-1.5 rounded-full bg-zinc-800 text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 py-4">
              {secondaryItems.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelect(item.id)}
                    className={`flex items-center gap-3 p-3.5 rounded-2xl border text-left transition-all ${
                      isActive
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                        : 'bg-zinc-900/60 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    <Icon className="w-5 h-5 text-emerald-400 shrink-0" />
                    <span className="text-xs font-bold">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-zinc-800/80">
              <button
                onClick={() => {
                  logout();
                  setSheetOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-xs font-bold text-red-400 bg-red-500/10 border border-red-500/20"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Bottom Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 md:hidden glass-panel border-t border-zinc-800/80 px-2 py-2 flex items-center justify-around shadow-2xl safe-area-bottom">
        {primaryItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;

          return (
            <button
              key={item.id}
              onClick={() => handleSelect(item.id)}
              className={`flex flex-col items-center py-1 px-3 rounded-2xl transition-all ${
                isActive
                  ? 'text-emerald-400 font-extrabold scale-105'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Icon className={`w-5 h-5 mb-0.5 ${isActive ? 'drop-shadow-[0_0_8px_rgba(34,197,94,0.7)]' : ''}`} />
              <span className="text-[10px] tracking-tight">{item.label}</span>
            </button>
          );
        })}

        {/* More Hub Button */}
        <button
          onClick={() => setSheetOpen(true)}
          className={`flex flex-col items-center py-1 px-3 rounded-2xl transition-all ${
            sheetOpen || secondaryItems.some(i => i.id === activePage)
              ? 'text-emerald-400 font-bold scale-105'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Grid className="w-5 h-5 mb-0.5" />
          <span className="text-[10px]">More</span>
        </button>
      </nav>
    </>
  );
};

