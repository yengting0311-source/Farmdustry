
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { 
  BuildingType, 
  Tile, 
  Direction, 
  Particle, 
  Item,
  GameState,
  GameMode
} from '../types';
import { 
  TILE_SIZE, 
  GRID_W, 
  GRID_H, 
  COSTS
} from '../constants';

// Import refactored modules
import { generateMap } from './game/MapGenerator';
import { updateGameLogic, createParticles } from './game/GameLogic';
import { renderGame, renderStaticMap } from './game/GameRenderer';
import { ActionOverlay } from './ui/ActionOverlay';

interface GameCanvasProps {
  gameMode: GameMode;
  selectedBuilding: BuildingType;
  rotation: Direction;
  onStateUpdate: (state: GameState, buildingCounts: Record<BuildingType, number>) => void;
}

interface PendingBuild {
    x: number;
    y: number;
    rotation: Direction;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ gameMode, selectedBuilding, rotation, onStateUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const staticBgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  
  // Camera State
  const cameraRef = useRef({ 
    x: -GRID_W * TILE_SIZE / 2 + window.innerWidth / 2,
    y: -GRID_H * TILE_SIZE / 2 + window.innerHeight / 2, 
    scale: 1 
  });
  
  // Selection State (Multi-selection)
  const [pendingBuilds, setPendingBuilds] = useState<PendingBuild[]>([]);

  // Input Tracking
  const isDraggingCameraRef = useRef(false);
  const isPaintingRef = useRef(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });
  const touchDistRef = useRef<number>(0);
  
  // Game State Refs
  const gridRef = useRef<Tile[][]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const itemsRef = useRef<Item[]>([]);
  
  const stateRef = useRef<GameState>({
    money: 150,
    score: 0,
    power: 0,
    maxPower: 500,
    startTime: Date.now()
  });
  
  const lastTimeRef = useRef<number>(0);

  // Clear selection when changing tools
  useEffect(() => {
    setPendingBuilds([]);
  }, [selectedBuilding]);

  // Handle Window Resize
  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Initialize Grid & Static Cache
  useEffect(() => {
    // 1. Generate Map Data
    gridRef.current = generateMap(gameMode);
    
    // 2. Center camera logic
    const coreX = Math.floor(GRID_W / 2);
    const coreY = Math.floor(GRID_H / 2);
    const startX = coreX * TILE_SIZE + TILE_SIZE / 2;
    const startY = coreY * TILE_SIZE + TILE_SIZE / 2;
    cameraRef.current.x = window.innerWidth / 2 - startX;
    cameraRef.current.y = window.innerHeight / 2 - startY;

    // 3. Prerender Static Background
    staticBgCanvasRef.current = renderStaticMap(gridRef.current);
  }, [gameMode]);

  // Sync initial money logic
  useEffect(() => {
      if (gameMode === GameMode.SANDBOX) {
          stateRef.current.money = 9999;
      }
  }, [gameMode]);

  // Game Loop
  const tick = useCallback((time: number) => {
    const dt = time - lastTimeRef.current;
    lastTimeRef.current = time;

    // Logic Update
    updateGameLogic(
        Math.min(dt, 50), 
        gridRef.current, 
        itemsRef.current, 
        particlesRef.current, 
        stateRef.current
    );

    // Rendering
    if (canvasRef.current && staticBgCanvasRef.current) {
        const ctx = canvasRef.current.getContext('2d', { alpha: false });
        if (ctx) {
            renderGame(
                ctx,
                staticBgCanvasRef.current,
                gridRef.current,
                itemsRef.current,
                particlesRef.current,
                cameraRef.current,
                canvasRef.current.width,
                canvasRef.current.height,
                pendingBuilds, // Pass the array of pending builds
                selectedBuilding,
                // Pass the current rotation for new potential ghosts, 
                // though pendingBuilds have their own stored rotation.
                rotation 
            );
        }
    }
    
    // Sync React State
    if (Math.floor(time / 500) % 2 !== Math.floor((time - dt) / 500) % 2) {
        const counts = {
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
        };
        gridRef.current.forEach(row => {
            row.forEach(tile => {
                if (tile.type in counts) counts[tile.type]++;
            });
        });
        onStateUpdate({...stateRef.current}, counts);
    }

    requestAnimationFrame(tick);
  }, [onStateUpdate, pendingBuilds, rotation, selectedBuilding]); 


  useEffect(() => {
    const rAF = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rAF);
  }, [tick]);


  // --- INTERACTION ---

  const screenToWorld = (sx: number, sy: number) => {
    const { x, y, scale } = cameraRef.current;
    return {
        x: (sx - x) / scale,
        y: (sy - y) / scale
    };
  };

  const getTileFromScreen = (sx: number, sy: number) => {
      const world = screenToWorld(sx, sy);
      return {
          x: Math.floor(world.x / TILE_SIZE),
          y: Math.floor(world.y / TILE_SIZE)
      };
  };

  const handleWheel = (e: React.WheelEvent) => {
    const zoomSensitivity = 0.001;
    const { x, y, scale } = cameraRef.current;
    const newScale = Math.min(Math.max(0.2, scale - e.deltaY * zoomSensitivity), 3.0);
    const mouseX = e.clientX;
    const mouseY = e.clientY;
    const worldX = (mouseX - x) / scale;
    const worldY = (mouseY - y) / scale;
    const newX = mouseX - worldX * newScale;
    const newY = mouseY - worldY * newScale;
    cameraRef.current = { x: newX, y: newY, scale: newScale };
  };

  // Add a tile to the pending list
  const handleInteraction = (screenX: number, screenY: number) => {
      if (selectedBuilding === BuildingType.NONE) return;

      const pos = getTileFromScreen(screenX, screenY);
      if (pos.x < 0 || pos.x >= GRID_W || pos.y < 0 || pos.y >= GRID_H) return;
      
      setPendingBuilds(prev => {
          // Prevent duplicates
          if (prev.some(p => p.x === pos.x && p.y === pos.y)) return prev;
          
          // Add new pending build
          return [...prev, { x: pos.x, y: pos.y, rotation }];
      });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
      // Middle/Right click or Move Tool -> Camera Drag
      if (e.button === 1 || e.button === 2 || (e.button === 0 && selectedBuilding === BuildingType.NONE)) {
          isDraggingCameraRef.current = true;
          lastMouseRef.current = { x: e.clientX, y: e.clientY };
          return;
      }
      
      // Left click with tool -> Painting
      if (e.button === 0) {
          isPaintingRef.current = true;
          handleInteraction(e.clientX, e.clientY);
      }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
      if (isDraggingCameraRef.current) {
          const dx = e.clientX - lastMouseRef.current.x;
          const dy = e.clientY - lastMouseRef.current.y;
          cameraRef.current.x += dx;
          cameraRef.current.y += dy;
          lastMouseRef.current = { x: e.clientX, y: e.clientY };
      } else if (isPaintingRef.current) {
          handleInteraction(e.clientX, e.clientY);
      }
  };

  const handleMouseUp = () => { 
      isDraggingCameraRef.current = false; 
      isPaintingRef.current = false;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        touchDistRef.current = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
    } else if (e.touches.length === 1) {
        const t = e.touches[0];
        if (selectedBuilding === BuildingType.NONE) {
            isDraggingCameraRef.current = true;
            lastMouseRef.current = { x: t.clientX, y: t.clientY };
        } else {
            isPaintingRef.current = true;
            handleInteraction(t.clientX, t.clientY);
        }
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
      if (e.touches.length === 2) {
          // Pinch Zoom
          const t1 = e.touches[0];
          const t2 = e.touches[1];
          const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
          if (touchDistRef.current > 0) {
              const delta = dist - touchDistRef.current;
              const { x, y, scale } = cameraRef.current;
              const newScale = Math.min(Math.max(0.2, scale + delta * 0.005), 3.0);
              const cx = (t1.clientX + t2.clientX) / 2;
              const cy = (t1.clientY + t2.clientY) / 2;
              const worldX = (cx - x) / scale;
              const worldY = (cy - y) / scale;
              cameraRef.current = { x: cx - worldX * newScale, y: cy - worldY * newScale, scale: newScale };
              touchDistRef.current = dist;
          }
      } else if (e.touches.length === 1) {
           const t = e.touches[0];
           if (isDraggingCameraRef.current) {
               const dx = t.clientX - lastMouseRef.current.x;
               const dy = t.clientY - lastMouseRef.current.y;
               cameraRef.current.x += dx;
               cameraRef.current.y += dy;
               lastMouseRef.current = { x: t.clientX, y: t.clientY };
           } else if (isPaintingRef.current) {
               handleInteraction(t.clientX, t.clientY);
           }
      }
  };

  const handleTouchEnd = () => { 
      isDraggingCameraRef.current = false; 
      isPaintingRef.current = false;
      touchDistRef.current = 0; 
  };

  const confirmAction = () => {
      if (pendingBuilds.length === 0) return;
      
      // Process all pending builds
      pendingBuilds.forEach(({ x, y, rotation: buildRotation }) => {
          const tile = gridRef.current[y][x];

          // DELETE ACTION
          if (selectedBuilding === BuildingType.DELETE) {
              if (tile.type !== BuildingType.NONE && tile.type !== BuildingType.CORE) {
                  stateRef.current.money += Math.floor(COSTS[tile.type] * 0.5); 
                  tile.type = BuildingType.NONE;
                  createParticles(particlesRef.current, x, y, '#ef4444', 8); 
              }
          } 
          // BUILD ACTION
          else {
              if (tile.type === BuildingType.NONE) {
                  const cost = COSTS[selectedBuilding];
                  if (stateRef.current.money >= cost) {
                      stateRef.current.money -= cost;
                      tile.type = selectedBuilding;
                      tile.rotation = buildRotation;
                      createParticles(particlesRef.current, x, y, '#fff', 5);
                  }
              }
          }
      });

      setPendingBuilds([]);
  };

  const cancelAction = () => {
      setPendingBuilds([]);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
      e.preventDefault();
      setPendingBuilds([]);
  };

  const totalCost = pendingBuilds.length * (selectedBuilding !== BuildingType.DELETE ? COSTS[selectedBuilding] : 0);

  return (
    <>
        <canvas 
            ref={canvasRef}
            className="block touch-none"
            onWheel={handleWheel}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onContextMenu={handleContextMenu}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
        />
        
        {pendingBuilds.length > 0 && selectedBuilding !== BuildingType.NONE && (
            <ActionOverlay 
                onConfirm={confirmAction}
                onCancel={cancelAction}
                isDelete={selectedBuilding === BuildingType.DELETE}
                cost={totalCost}
            />
        )}
    </>
  );
};

export default GameCanvas;
