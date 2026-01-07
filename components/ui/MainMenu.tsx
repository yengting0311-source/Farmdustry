import React from 'react';
import { GameMode } from '../../types';
import { CampaignIcon, SandboxIcon } from './icons';

interface MainMenuProps {
  onStart: (mode: GameMode) => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({ onStart }) => {
  return (
    <div className="fixed inset-0 bg-slate-950 flex flex-col items-center justify-center z-50 overflow-hidden">
      {/* Background Decor */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black opacity-80"></div>
      <div className="absolute inset-0 opacity-20 pointer-events-none" 
           style={{ 
             backgroundImage: 'linear-gradient(rgba(71, 85, 105, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(71, 85, 105, 0.1) 1px, transparent 1px)', 
             backgroundSize: '40px 40px' 
           }}>
      </div>
      
      {/* Vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(transparent_0%,_#020617_90%)] pointer-events-none"></div>

      <div className="relative z-10 flex flex-col items-center">
        {/* Title Section */}
        <div className="mb-16 text-center">
          <h1 className="text-6xl md:text-9xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-slate-200 to-slate-600 drop-shadow-2xl">
            FARMUSTRY
          </h1>
          <div className="flex items-center justify-center gap-4 mt-4">
               <div className="h-px w-12 bg-emerald-500/50"></div>
               <p className="text-emerald-500 font-mono text-sm tracking-[0.3em] uppercase glow">
                 Industrial Automation Protocol
               </p>
               <div className="h-px w-12 bg-emerald-500/50"></div>
          </div>
        </div>

        {/* Buttons Container */}
        <div className="flex flex-col gap-6 w-72">
            {/* Start Normal Button */}
            <button 
              onClick={() => onStart(GameMode.NORMAL)}
              className="group relative px-8 py-5 bg-slate-900 border border-emerald-900/50 text-emerald-100 font-bold tracking-widest uppercase transition-all duration-300 hover:bg-slate-800 hover:border-emerald-500 hover:shadow-[0_0_30px_rgba(16,185,129,0.2)]"
              style={{ clipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)' }}
            >
              <div className="flex items-center justify-between">
                 <span className="flex items-center gap-4">
                     <span className="w-5 h-5 text-emerald-500"><CampaignIcon /></span>
                     Campaign
                 </span>
                 <span className="opacity-0 group-hover:opacity-100 transition-opacity text-emerald-500">»</span>
              </div>
              
              {/* Corner Accents */}
              <div className="absolute top-0 left-0 w-3 h-3 border-l border-t border-emerald-500 opacity-50 group-hover:opacity-100"></div>
              <div className="absolute bottom-0 right-0 w-3 h-3 border-r border-b border-emerald-500 opacity-50 group-hover:opacity-100"></div>
            </button>

            {/* Start Sandbox Button */}
            <button 
              onClick={() => onStart(GameMode.SANDBOX)}
              className="group relative px-8 py-5 bg-slate-900 border border-amber-900/50 text-amber-100 font-bold tracking-widest uppercase transition-all duration-300 hover:bg-slate-800 hover:border-amber-500 hover:shadow-[0_0_30px_rgba(245,158,11,0.2)]"
              style={{ clipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)' }}
            >
              <div className="flex items-center justify-between">
                 <span className="flex items-center gap-4">
                    <span className="w-5 h-5 text-amber-500"><SandboxIcon /></span>
                    Sandbox
                 </span>
                 <span className="opacity-0 group-hover:opacity-100 transition-opacity text-amber-500">»</span>
              </div>
              
              {/* Corner Accents */}
              <div className="absolute top-0 left-0 w-3 h-3 border-l border-t border-amber-500 opacity-50 group-hover:opacity-100"></div>
              <div className="absolute bottom-0 right-0 w-3 h-3 border-r border-b border-amber-500 opacity-50 group-hover:opacity-100"></div>
            </button>
        </div>

        {/* Footer */}
        <div className="absolute bottom-8 text-slate-600 text-[10px] font-mono tracking-widest flex flex-col items-center gap-1">
           <div className="w-px h-8 bg-gradient-to-b from-transparent to-slate-700 mb-2"></div>
           v1.1.2 • SYSTEM OPERATIONAL
        </div>
      </div>
    </div>
  );
};