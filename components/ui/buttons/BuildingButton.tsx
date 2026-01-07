import React, { ReactNode } from 'react';
import { BuildingType } from '../../../types';
import { COSTS } from '../../../config/constants';

interface BuildingButtonProps {
    type: BuildingType;
    label: string;
    icon: ReactNode;
    selected: boolean;
    onClick: () => void;
}

export const BuildingButton: React.FC<BuildingButtonProps> = ({ type, label, icon, selected, onClick }) => {
    const cost = COSTS[type];
    
    return (
        <button
            onClick={onClick}
            className={`
                flex flex-col items-center justify-center w-16 h-16 rounded-md transition-all border-2 relative overflow-hidden group shrink-0
                ${selected 
                    ? 'bg-slate-800 border-indigo-400 text-indigo-300 shadow-[0_0_15px_rgba(79,70,229,0.4)] scale-105 z-10' 
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-800 hover:border-slate-500 hover:text-slate-200'}
            `}
            style={{
                clipPath: selected 
                   ? 'polygon(0 0, 100% 0, 100% 100%, 0 100%)' 
                   : 'polygon(10% 0, 100% 0, 100% 90%, 90% 100%, 0 100%, 0 10%)'
            }}
        >
            <div className={`w-8 h-8 mb-1 transition-transform group-hover:scale-110 ${selected ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-300'}`}>
                {icon}
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
            
            {/* Tech Decoration Lines */}
            <div className="absolute top-0.5 right-0.5 w-1 h-1 bg-current opacity-50"></div>
            <div className="absolute bottom-0.5 left-0.5 w-1 h-1 bg-current opacity-50"></div>

            {/* Cost bar visual */}
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/40">
                <div className="h-full bg-amber-600" style={{width: '100%'}}></div> 
            </div>
            
            <span className="absolute top-0 right-1 text-[9px] font-mono font-bold opacity-70">${cost}</span>
        </button>
    );
};