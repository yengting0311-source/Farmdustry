import React from 'react';

interface ActionOverlayProps {
  onConfirm: () => void;
  onCancel: () => void;
  isDelete: boolean;
  cost?: number;
}

export const ActionOverlay: React.FC<ActionOverlayProps> = ({ onConfirm, onCancel, isDelete, cost }) => {
  return (
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-3 z-20 pointer-events-none">
      {/* Visual Guide Box (Optional, mostly for centering context) */}
      
      <div className="flex gap-4 pointer-events-auto mt-24 md:mt-0 md:translate-y-16">
        <button
          onClick={onCancel}
          className="w-14 h-14 rounded-full bg-slate-800/90 border-2 border-slate-600 text-slate-300 flex items-center justify-center shadow-lg backdrop-blur hover:bg-slate-700 active:scale-95 transition-all"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <button
          onClick={onConfirm}
          className={`w-14 h-14 rounded-full border-2 text-white flex items-center justify-center shadow-lg backdrop-blur active:scale-95 transition-all
            ${isDelete 
              ? 'bg-red-600/90 border-red-400 hover:bg-red-500 shadow-[0_0_15px_rgba(220,38,38,0.5)]' 
              : 'bg-emerald-600/90 border-emerald-400 hover:bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]'
            }`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </button>
      </div>

      {!isDelete && cost !== undefined && (
          <div className="bg-black/60 backdrop-blur px-3 py-1 rounded-full text-xs font-mono text-amber-400 border border-amber-500/30">
              Cost: ${cost}
          </div>
      )}
    </div>
  );
};