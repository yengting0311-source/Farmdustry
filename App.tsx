
import React, { useState, useEffect } from 'react';
import GameCanvas from './components/game/GameCanvas';
import { HUD } from './components/ui/HUD';
import { Advisor } from './components/ui/Advisor';
import { Toolbar } from './components/ui/Toolbar';
import { MainMenu } from './components/ui/MainMenu';
import { BuildingType, GameState, Direction, GameMode } from './types';
import { getStrategicAdvice } from './services/geminiService';

const App: React.FC = () => {
  const [hasStarted, setHasStarted] = useState(false);
  const [gameMode, setGameMode] = useState<GameMode>(GameMode.NORMAL);
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingType>(BuildingType.NONE);
  const [rotation, setRotation] = useState<Direction>(Direction.NORTH);
  const [gameState, setGameState] = useState<GameState>({
    money: 150,
    score: 0,
    power: 0,
    maxPower: 500,
    startTime: Date.now()
  });
  const [advice, setAdvice] = useState<string>("Scanning environment...");
  const [buildingCounts, setBuildingCounts] = useState<Record<BuildingType, number>>({
    [BuildingType.NONE]: 0,
    [BuildingType.WALL]: 0,
    [BuildingType.DRILL]: 0,
    [BuildingType.CONVEYOR]: 0,
    [BuildingType.PUMP]: 0,
    [BuildingType.CONDUIT]: 0,
    [BuildingType.COAL_GENERATOR]: 0,
    [BuildingType.BATTERY]: 0,
    [BuildingType.GAS_TANK]: 0,
    [BuildingType.POWER_NODE]: 0,
    [BuildingType.STRUCTURE_BODY]: 0,
    [BuildingType.CORE]: 1,
    [BuildingType.DELETE]: 0,
  });

  const [loadingAdvice, setLoadingAdvice] = useState(false);

  // Handle Game Start
  const handleStart = (mode: GameMode) => {
    setGameMode(mode);
    setHasStarted(true);
    // Give more money in Sandbox
    if (mode === GameMode.SANDBOX) {
        setGameState(prev => ({ ...prev, money: 9999 }));
    }
  };

  // Handle Rotation
  const handleRotate = () => {
    setRotation(prev => (prev + 1) % 4);
  };

  // Keyboard listeners (Global)
  useEffect(() => {
    if (!hasStarted) return;
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'r' || e.key === 'R') {
        handleRotate();
      }
      if (e.key === 'Escape') {
          setSelectedBuilding(BuildingType.NONE);
      }
      // Quick keys for common items could go here
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasStarted]);

  // Sync state from Canvas
  const handleStateUpdate = (newState: GameState, counts: Record<BuildingType, number>) => {
    setGameState(newState);
    setBuildingCounts(counts);
  };

  // Poll for advice
  useEffect(() => {
    if (!hasStarted) return;

    const interval = setInterval(() => {
        setLoadingAdvice(true);
        getStrategicAdvice(gameState, buildingCounts).then(text => {
            setAdvice(text);
            setLoadingAdvice(false);
        });
    }, 20000);
    return () => clearInterval(interval);
  }, [hasStarted, gameState.money, buildingCounts]);

  if (!hasStarted) {
    return <MainMenu onStart={handleStart} />;
  }

  return (
    <div className="fixed inset-0 bg-slate-950 text-slate-100 font-sans overflow-hidden">
      
      <GameCanvas 
          gameMode={gameMode}
          selectedBuilding={selectedBuilding}
          rotation={rotation}
          onStateUpdate={handleStateUpdate}
          onSelectBuilding={setSelectedBuilding} // Pass the pipette handler
      />

      <HUD 
          money={gameState.money} 
          score={gameState.score} 
          power={gameState.power} 
          maxPower={gameState.maxPower}
      />
      
      <Advisor advice={advice} loading={loadingAdvice} />

      <Toolbar 
        selectedBuilding={selectedBuilding} 
        onSelect={setSelectedBuilding} 
        onRotate={handleRotate}
        rotation={rotation}
      />
    </div>
  );
};

export default App;
