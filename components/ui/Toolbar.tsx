
import React, { useState, useEffect } from 'react';
import { BuildingType, Direction } from '../../types';
import { COSTS } from '../../config/constants';
import { 
    DrillIcon, 
    ConveyorIcon, 
    WallIcon, 
    PumpIcon, 
    ConduitIcon, 
    RotateIcon, 
    DeleteIcon,
    GeneratorIcon,
    TankIcon,
    PowerNodeIcon,
    HammerIcon,
    CheckIcon,
    ArrowUpIcon,
    MoneyIcon,
    BatteryIcon
} from './icons';

interface ToolbarProps {
  selectedBuilding: BuildingType;
  onSelect: (type: BuildingType) => void;
  onRotate: () => void;
  rotation: Direction;
}

enum Category {
    LOGISTICS = 'LOGISTICS',
    PRODUCTION = 'PRODUCTION',
    POWER = 'POWER',
    DEFENSE = 'DEFENSE',
}

const CATEGORY_ITEMS: Record<Category, BuildingType[]> = {
    [Category.LOGISTICS]: [BuildingType.CONVEYOR, BuildingType.CONDUIT],
    [Category.PRODUCTION]: [BuildingType.DRILL, BuildingType.PUMP],
    [Category.POWER]: [BuildingType.COAL_GENERATOR, BuildingType.BATTERY, BuildingType.POWER_NODE, BuildingType.GAS_TANK],
    [Category.DEFENSE]: [BuildingType.WALL],
};

const BUILDING_NAMES: Record<BuildingType, string> = {
    [BuildingType.NONE]: 'Cursor',
    [BuildingType.WALL]: 'Copper Wall',
    [BuildingType.DRILL]: 'Mech Drill',
    [BuildingType.PUMP]: 'Pump',
    [BuildingType.CONVEYOR]: 'Conveyor',
    [BuildingType.CONDUIT]: 'Conduit',
    [BuildingType.COAL_GENERATOR]: 'Combustion Gen',
    [BuildingType.BATTERY]: 'Battery',
    [BuildingType.GAS_TANK]: 'Fluid Tank',
    [BuildingType.POWER_NODE]: 'Power Node',
    [BuildingType.STRUCTURE_BODY]: 'Structure',
    [BuildingType.CORE]: 'Core',
    [BuildingType.DELETE]: 'Deconstruct',
};

const BuildingIcon = ({ type }: { type: BuildingType }) => {
    switch (type) {
        case BuildingType.DRILL: return <DrillIcon />;
        case BuildingType.CONVEYOR: return <ConveyorIcon />;
        case BuildingType.WALL: return <WallIcon />;
        case BuildingType.PUMP: return <PumpIcon />;
        case BuildingType.CONDUIT: return <ConduitIcon />;
        case BuildingType.GAS_TANK: return <TankIcon />;
        case BuildingType.COAL_GENERATOR: return <GeneratorIcon />;
        case BuildingType.BATTERY: return <BatteryIcon />;
        case BuildingType.POWER_NODE: return <PowerNodeIcon />;
        default: return null;
    }
};

export const Toolbar: React.FC<ToolbarProps> = ({ selectedBuilding, onSelect, onRotate, rotation }) => {
  const [activeCategory, setActiveCategory] = useState<Category>(Category.LOGISTICS);
  const [isOpen, setIsOpen] = useState(true);

  // Auto-switch category if an item is selected from a different one programmatically
  useEffect(() => {
      if (selectedBuilding !== BuildingType.NONE && selectedBuilding !== BuildingType.DELETE) {
          const cat = Object.entries(CATEGORY_ITEMS).find(([_, items]) => items.includes(selectedBuilding));
          if (cat) setActiveCategory(cat[0] as Category);
      }
  }, [selectedBuilding]);

  const handleToggle = () => setIsOpen(!isOpen);

  return (
    <div className="absolute bottom-4 left-4 z-30 flex flex-col gap-1 w-64 md:w-80 font-sans select-none">
        
        {/* TOP: Info Panel (Only visible when open and building selected) */}
        {isOpen && selectedBuilding !== BuildingType.NONE && selectedBuilding !== BuildingType.DELETE && (
            <div className="bg-slate-800 border-2 border-slate-600 border-b-0 p-2 flex items-center justify-between text-slate-200">
                <div className="flex items-center gap-2">
                    <div className="w-6 h-6 text-amber-400">
                        <BuildingIcon type={selectedBuilding} />
                    </div>
                    <span className="font-bold text-sm">{BUILDING_NAMES[selectedBuilding]}</span>
                </div>
                <div className="flex items-center gap-1 text-amber-400 bg-slate-900/50 px-2 py-0.5 rounded">
                    <div className="w-3 h-3"><MoneyIcon /></div>
                    <span className="font-mono text-xs font-bold">{COSTS[selectedBuilding]}</span>
                </div>
            </div>
        )}

        {/* MIDDLE: Main Content Area */}
        {isOpen && (
            <div className="flex h-48 bg-slate-900 border-2 border-slate-600 shadow-2xl relative">
                
                {/* Left: Grid Area */}
                <div className="flex-1 p-1 grid grid-cols-4 grid-rows-4 gap-1 content-start overflow-y-auto">
                    {CATEGORY_ITEMS[activeCategory].map((type) => (
                        <button
                            key={type}
                            onClick={() => onSelect(type)}
                            className={`
                                aspect-square relative group border-2 transition-all
                                ${selectedBuilding === type 
                                    ? 'bg-slate-800 border-amber-400 text-amber-400 z-10' 
                                    : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200'}
                            `}
                        >
                            <div className="p-1.5 w-full h-full">
                                <BuildingIcon type={type} />
                            </div>
                            {/* Cost Overlay */}
                            <span className="absolute bottom-0.5 right-0.5 text-[8px] font-mono opacity-60">
                                {COSTS[type]}
                            </span>
                        </button>
                    ))}
                    
                    {/* Fill empty slots visually if needed */}
                    {[...Array(16 - CATEGORY_ITEMS[activeCategory].length)].map((_, i) => (
                        <div key={i} className="aspect-square bg-slate-900/30 border border-slate-800/50"></div>
                    ))}
                </div>

                {/* Right: Category Tabs */}
                <div className="w-12 bg-slate-950 flex flex-col gap-1 p-1 border-l border-slate-700">
                    <button 
                        onClick={() => setActiveCategory(Category.LOGISTICS)}
                        className={`w-full aspect-square p-2 rounded border-2 transition-colors ${activeCategory === Category.LOGISTICS ? 'border-amber-400 text-amber-400 bg-slate-800' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
                    >
                        <ConveyorIcon />
                    </button>
                    <button 
                        onClick={() => setActiveCategory(Category.PRODUCTION)}
                        className={`w-full aspect-square p-2 rounded border-2 transition-colors ${activeCategory === Category.PRODUCTION ? 'border-amber-400 text-amber-400 bg-slate-800' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
                    >
                        <DrillIcon />
                    </button>
                    <button 
                        onClick={() => setActiveCategory(Category.POWER)}
                        className={`w-full aspect-square p-2 rounded border-2 transition-colors ${activeCategory === Category.POWER ? 'border-amber-400 text-amber-400 bg-slate-800' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
                    >
                        <PowerNodeIcon />
                    </button>
                    <button 
                        onClick={() => setActiveCategory(Category.DEFENSE)}
                        className={`w-full aspect-square p-2 rounded border-2 transition-colors ${activeCategory === Category.DEFENSE ? 'border-amber-400 text-amber-400 bg-slate-800' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
                    >
                        <WallIcon />
                    </button>
                </div>
            </div>
        )}

        {/* BOTTOM: Action Bar */}
        <div className="flex gap-1 h-12">
            {/* Destruct Tool */}
            <button 
                onClick={() => {
                    setIsOpen(false);
                    onSelect(BuildingType.DELETE);
                }}
                className={`flex-1 bg-slate-800 border-2 flex items-center justify-center transition-colors group
                    ${selectedBuilding === BuildingType.DELETE 
                        ? 'border-red-500 text-red-500 bg-red-950/30' 
                        : 'border-slate-600 text-slate-400 hover:bg-slate-700 hover:text-slate-200'}
                `}
            >
                <div className="w-6 h-6"><DeleteIcon /></div>
            </button>

            {/* Build Menu Toggle (Hammer) */}
            {!isOpen ? (
                 <button 
                    onClick={() => setIsOpen(true)}
                    className="flex-1 bg-slate-800 border-2 border-amber-400 text-amber-400 flex items-center justify-center hover:bg-slate-700"
                >
                    <div className="w-6 h-6"><HammerIcon /></div>
                </button>
            ) : (
                <div className="flex-1 bg-slate-900/50 border-2 border-slate-800"></div> // Spacer
            )}

            {/* Rotate Tool */}
            <button 
                onClick={onRotate}
                className="flex-1 bg-slate-800 border-2 border-slate-600 text-slate-400 flex items-center justify-center hover:bg-slate-700 hover:text-white hover:border-slate-500 active:translate-y-0.5 transition-all"
            >
                <div 
                    className="w-6 h-6 transition-transform duration-200"
                    style={{ transform: `rotate(${rotation * 90}deg)` }}
                >
                    <ArrowUpIcon />
                </div>
            </button>

            {/* Close / Confirm */}
            <button 
                onClick={() => {
                    setIsOpen(false);
                    if (selectedBuilding !== BuildingType.DELETE) {
                        // Keep selection active but close menu, or deselect?
                        // Usually confirms selection.
                    }
                }}
                className="flex-1 bg-slate-800 border-2 border-slate-600 text-emerald-500 flex items-center justify-center hover:bg-slate-700 hover:border-emerald-500 hover:text-emerald-400 active:bg-emerald-900/20"
            >
                <div className="w-8 h-8"><CheckIcon /></div>
            </button>
        </div>

    </div>
  );
};
