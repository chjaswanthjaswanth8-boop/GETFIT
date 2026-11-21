import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { BackgroundOverlay } from './components/BackgroundOverlay';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { BottomNav } from './components/BottomNav';

// Pages
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { FoodAnalyzerPage } from './pages/FoodAnalyzerPage';
import { StepTrackerPage } from './pages/StepTrackerPage';
import { WaterTrackerPage } from './pages/WaterTrackerPage';
import { WorkoutPlannerPage } from './pages/WorkoutPlannerPage';
import { BodyAnalyzerPage } from './pages/BodyAnalyzerPage';
import { BodyComparisonPage } from './pages/BodyComparisonPage';
import { RemindersPage } from './pages/RemindersPage';
import { FitnessAssistantPage } from './pages/FitnessAssistantPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { SettingsPage } from './pages/SettingsPage';

const AppContent: React.FC = () => {
  const { user, loading } = useAuth();
  const [activePage, setActivePage] = useState<string>('dashboard');

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-black text-white">
        <BackgroundOverlay />
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">Initializing GETFIT Platform...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen relative">
        <BackgroundOverlay />
        <AuthPage />
      </div>
    );
  }

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage onNavigate={setActivePage} />;
      case 'food':
        return <FoodAnalyzerPage onNavigate={setActivePage} />;
      case 'steps':
        return <StepTrackerPage />;
      case 'water':
        return <WaterTrackerPage />;
      case 'workouts':
        return <WorkoutPlannerPage />;
      case 'body':
        return <BodyAnalyzerPage onNavigate={setActivePage} />;
      case 'comparison':
        return <BodyComparisonPage />;
      case 'reminders':
        return <RemindersPage />;
      case 'assistant':
        return <FitnessAssistantPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage onNavigate={setActivePage} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative text-zinc-100 selection:bg-emerald-500 selection:text-black">
      {/* Global Background Layer with Dark Transparent Overlay (Present on Every Single Page) */}
      <BackgroundOverlay />

      {/* Top Navbar */}
      <Navbar activePage={activePage} onNavigate={setActivePage} />

      {/* Main Layout Container */}
      <div className="flex flex-1 w-full max-w-[1600px] mx-auto">
        {/* Desktop Sidebar */}
        <Sidebar activePage={activePage} onNavigate={setActivePage} />

        {/* Dynamic Page View */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-full">
          {renderPage()}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <BottomNav activePage={activePage} onNavigate={setActivePage} />
    </div>
  );
};

export function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;

