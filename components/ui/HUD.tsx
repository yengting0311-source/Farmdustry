
import React from 'react';
import { BoxIcon, MoneyIcon, LightningIcon } from './icons';

interface HUDProps {
  money: number;
  score: number;
  power?: number;
  maxPower?: number; // New prop
}

// Helper to format large numbers
const fmt = (n: number) => {
    if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
    return n;
};

export const HUD: React.FC<HUDProps> = ({ money, score, power = 0, maxPower = 500 }) => {
  return (
    <div className="absolute bottom-36 right-4 md:bottom-6 md:right-6 pointer-events-none z-10 flex flex-col gap-2 items-end">
      <div className="bg-slate-950/90 backdrop-blur-md border border-slate-800 flex flex-col gap-1 p-1 shadow-2xl rounded-sm clip-path-polygon"
           style={{clipPath: 'polygon(10% 0, 100% 0, 100% 90%, 90% 100%, 0 100%, 0 10%)'}}>
         
         {/* Resources (Money) */}
         <div className="flex items-center gap-3 bg-slate-900/50 px-4 py-2 border-b border-slate-800 min-w-[120px]">
            <div className="w-5 h-5 text-amber-500">
                <MoneyIcon />
            </div>
            <span className="text-amber-100 font-mono font-bold text-xl leading-none tracking-widest drop-shadow-[0_0_5px_rgba(245,158,11,0.5)]">
               {money}
            </span>
         </div>
         
         {/* Power */}
         <div className="flex items-center gap-3 bg-slate-900/50 px-4 py-2 border-b border-slate-800 min-w-[120px]">
            <div className="w-5 h-5 text-yellow-400 animate-pulse">
                <LightningIcon />
            </div>
            <div className="flex flex-col items-end leading-none">
                <span className="text-yellow-100 font-mono font-bold text-xl tracking-widest drop-shadow-[0_0_5px_rgba(250,204,21,0.5)]">
                   {Math.floor(power)}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                    / {fmt(maxPower)}
                </span>
            </div>
         </div>

         {/* Output (Score) */}
         <div className="flex items-center gap-3 bg-slate-900/50 px-4 py-2 min-w-[120px]">
             <div className="w-5 h-5 text-emerald-500">
                <BoxIcon />
             </div>
             <span className="text-emerald-100 font-mono font-bold text-xl leading-none tracking-widest drop-shadow-[0_0_5px_rgba(16,185,129,0.5)]">
               {score}
             </span>
         </div>

      </div>
    </div>
  );
};
