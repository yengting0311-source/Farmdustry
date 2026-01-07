import React, { ReactNode } from 'react';

interface ToolButtonProps {
    label: string;
    icon: ReactNode;
    active?: boolean;
    onClick: () => void;
    colorClass?: string;
    activeColorClass?: string;
}

export const ToolButton: React.FC<ToolButtonProps> = ({ 
    label, 
    icon, 
    active = false, 
    onClick, 
    colorClass = "bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-800 hover:border-slate-500",
    activeColorClass = "bg-red-900/40 border-red-500 text-red-400"
}) => {
    return (
        <button 
            className={`
              flex flex-col items-center justify-center w-16 h-16 rounded-md transition-all border-2 shrink-0 relative overflow-hidden group
              ${active ? activeColorClass : colorClass}
            `}
            style={{
                clipPath: 'polygon(10% 0, 100% 0, 100% 90%, 90% 100%, 0 100%, 0 10%)'
            }}
            onClick={onClick}
        >
            <div className="w-8 h-8 mb-1 group-hover:scale-110 transition-transform">
                {icon}
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
            
             {/* Tech Decoration */}
            <div className="absolute top-1 right-1 w-0.5 h-0.5 bg-current opacity-50"></div>
            <div className="absolute bottom-1 left-1 w-0.5 h-0.5 bg-current opacity-50"></div>
        </button>
    );
};