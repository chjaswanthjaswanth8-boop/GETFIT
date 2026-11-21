import React from 'react';
import { useAuth } from '../context/AuthContext';

export const BackgroundOverlay: React.FC = () => {
  const { backgroundImage } = useAuth();

  return (
    <div className="fixed inset-0 pointer-events-none z-[-1] overflow-hidden select-none">
      {/* Background Image Container */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-all duration-700 ease-out transform scale-105"
        style={{
          backgroundImage: `url('${backgroundImage}')`,
        }}
      />
      {/* Dark Transparent Graded Overlay to ensure all content & cards are crystal clear */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/85 via-black/88 to-[#050608]/95 backdrop-blur-[2px]" />
      
      {/* Subtle Neon Ambient Glow Orbs */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-green-500/10 rounded-full blur-3xl pointer-events-none" />
    </div>
  );
};

