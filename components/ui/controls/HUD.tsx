import React from 'react';

interface HUDProps {
  money: number;
  score: number;
}

export const HUD: React.FC<HUDProps> = ({ money, score }) => {
  return (
    <div className="absolute bottom-28 right-4 md:bottom-6 md:right-6 pointer-events-none z-10">
      <div className="bg-slate-900/80 backdrop-blur-md border border-slate-700/50 rounded-full px-5 py-2.5 flex items-center gap-5 pointer-events-auto shadow-2xl">
         
         {/* Resources (Money) */}
         <div className="flex items-center gap-2.5 border-r border-slate-700 pr-5">
            <div className="relative">
                <div className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.8)] animate-pulse"></div>
            </div>
            <span className="text-amber-100 font-mono font-bold text-lg leading-none tracking-tight">
               {money}
            </span>
         </div>

         {/* Output (Score) */}
         <div className="flex items-center gap-2">
             <span className="text-emerald-400 text-sm">📦</span>
             <span className="text-emerald-100 font-mono font-bold text-lg leading-none tracking-tight">
               {score}
             </span>
         </div>

      </div>
    </div>
  );
};
