import React from 'react';

interface AdvisorProps {
  advice: string;
  loading: boolean;
}

export const Advisor: React.FC<AdvisorProps> = ({ advice, loading }) => {
  return (
    <div className="absolute top-4 left-4 max-w-[300px] pointer-events-none z-10">
      <div className="bg-indigo-950/80 backdrop-blur p-3 rounded-xl border border-indigo-800 shadow-xl pointer-events-auto flex items-start gap-3">
        <div className={`mt-1.5 w-2 h-2 rounded-full bg-indigo-400 shrink-0 ${loading ? 'animate-pulse' : ''}`}></div>
        <div>
            <div className="text-[10px] text-indigo-300 font-bold uppercase mb-1">AI Supervisor</div>
            <div className="text-xs text-indigo-100 italic leading-relaxed">
               "{advice}"
            </div>
        </div>
      </div>
    </div>
  );
};
