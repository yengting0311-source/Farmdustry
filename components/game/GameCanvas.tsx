
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { 
  BuildingType, 
  Tile, 
  Direction, 
  Particle, 
  Item,
  GameState,
  GameMode
} from '../../types';
import { 
  TILE_SIZE, 
  GRID_W, 
  GRID_H, 
  COSTS,
  BUILDING_SIZES
} from '../../config/constants';

import { generateMap } from './MapGenerator';
import { updateGameLogic, createParticles } from './logic';
import { renderGame, renderStaticMap } from './render';
import { ActionOverlay } from '../ui/ActionOverlay';

interface GameCanvasProps {
  gameMode: GameMode;
  selectedBuilding: BuildingType;
  rotation: Direction;
  onStateUpdate: (state: GameState, buildingCounts: Record<BuildingType, number>) => void;
  onSelectBuilding?: (type: BuildingType) => void; 
}

interface PendingBuild {
    x: number;
    y: number;
    rotation: Direction;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ gameMode, selectedBuilding, rotation, onStateUpdate, onSelectBuilding }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const staticBgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  
  // Camera State
  const cameraRef = useRef({ 
    x: -GRID_W * TILE_SIZE / 2 + window.innerWidth / 2,
    y: -GRID_H * TILE_SIZE / 2 + window.innerHeight / 2, 
    scale: 1 
  });
  
  // Interaction State
  const [pendingBuilds, setPendingBuilds] = useState<PendingBuild[]>([]); 
  const cursorRef = useRef<{x: number, y: number} | null>(null); 

  // Input Tracking
  const isDraggingCameraRef = useRef(false);
  const isPaintingRef = useRef(false);
  const isDeletingRef = useRef(false); 
  const lastMouseRef = useRef({ x: 0, y: 0 });
  const touchDistRef = useRef<number>(0);
  const longPressTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isLongPressModeRef = useRef(false);
  const touchStartRef = useRef({ x: 0, y: 0 }); 
  const isTouchPanningRef = useRef(false); 

  // Game State Refs
  const gridRef = useRef<Tile[][]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const itemsRef = useRef<Item[]>([]);
  
  // PERFORMANCE: Reusable map to avoid GC
  const itemMapRef = useRef<Map<string, Item>>(new Map());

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
    gridRef.current = generateMap(gameMode);
    
    const coreX = Math.floor(GRID_W / 2);
    const coreY = Math.floor(GRID_H / 2);
    const startX = coreX * TILE_SIZE + TILE_SIZE / 2;
    const startY = coreY * TILE_SIZE + TILE_SIZE / 2;
    cameraRef.current.x = window.innerWidth / 2 - startX;
    cameraRef.current.y = window.innerHeight / 2 - startY;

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

    // Use reusable Map to reduce GC
    itemMapRef.current.clear();

    updateGameLogic(
        Math.min(dt, 50), 
        gridRef.current, 
        itemsRef.current, 
        particlesRef.current, 
        stateRef.current,
        itemMapRef.current // Pass the ref instance
    );

    if (canvasRef.current && staticBgCanvasRef.current) {
        const ctx = canvasRef.current.getContext('2d', { alpha: false });
        if (ctx) {
            const powerRatio = stateRef.current.maxPower > 0 ? stateRef.current.power / stateRef.current.maxPower : 0;
            renderGame(
                ctx,
                staticBgCanvasRef.current,
                gridRef.current,
                itemsRef.current,
                particlesRef.current,
                cameraRef.current,
                canvasRef.current.width,
                canvasRef.current.height,
                pendingBuilds, 
                selectedBuilding,
                rotation,
                powerRatio,
                cursorRef.current, 
                stateRef.current.money 
            );
        }
    }
    
    // Sync React State periodically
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


  // --- LOGIC: Instant Build / Delete ---

  const performBuild = (tx: number, ty: number, type: BuildingType, rot: Direction) => {
      if (tx < 0 || tx >= GRID_W || ty < 0 || ty >= GRID_H) return;
      
      const size = BUILDING_SIZES[type] || 1;
      
      // Boundary check for large buildings
      if (tx + size > GRID_W || ty + size > GRID_H) return;

      // 1. DELETE MODE
      if (type === BuildingType.DELETE) {
           const tile = gridRef.current[ty][tx];
           let targetX = tx;
           let targetY = ty;
           let targetType = tile.type;
           
           // If clicking a body part, find master
           if (tile.type === BuildingType.STRUCTURE_BODY && tile.masterX !== undefined && tile.masterY !== undefined) {
               targetX = tile.masterX;
               targetY = tile.masterY;
               targetType = gridRef.current[targetY][targetX].type;
           }

           if (targetType !== BuildingType.NONE && targetType !== BuildingType.CORE) {
               const targetSize = BUILDING_SIZES[targetType] || 1;
               stateRef.current.money += Math.floor(COSTS[targetType] * 0.5); // Refund 50%
               
               for(let dy=0; dy<targetSize; dy++) {
                   for(let dx=0; dx<targetSize; dx++) {
                       const t = gridRef.current[targetY + dy]?.[targetX + dx];
                       if(t) {
                           t.type = BuildingType.NONE;
                           t.masterX = undefined;
                           t.masterY = undefined;
                       }
                   }
               }
               createParticles(particlesRef.current, targetX, targetY, '#ef4444', 8 * targetSize); 
           }
           return;
      }

      // 2. BUILD MODE
      // Check collision / space
      let canBuild = true;
      for(let dy=0; dy<size; dy++) {
          for(let dx=0; dx<size; dx++) {
              const t = gridRef.current[ty + dy]?.[tx + dx];
              // Can only build on NONE (or replace if logic allowed, but for now strict)
              if(!t || t.type !== BuildingType.NONE) canBuild = false;
          }
      }

      if (canBuild) {
          const cost = COSTS[type];
          if (stateRef.current.money >= cost) {
              stateRef.current.money -= cost;
              
              const masterTile = gridRef.current[ty][tx];
              masterTile.type = type;
              masterTile.rotation = rot;
              masterTile.inventory = 0;
              masterTile.liquidAmount = 0;
              masterTile.lastMineTime = performance.now(); // Reset timer on build
              
              if (size > 1) {
                  for(let dy=0; dy<size; dy++) {
                      for(let dx=0; dx<size; dx++) {
                          if (dy === 0 && dx === 0) continue; 
                          const t = gridRef.current[ty + dy][tx + dx];
                          t.type = BuildingType.STRUCTURE_BODY;
                          t.masterX = tx;
                          t.masterY = ty;
                      }
                  }
              }

              createParticles(particlesRef.current, tx, ty, '#fff', 5 * size);
          }
      }
  };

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

  // --- MOUSE INPUT ---
  
  const handleMouseDown = (e: React.MouseEvent) => {
      // Middle Click (Pipette)
      if (e.button === 1) {
          e.preventDefault();
          const pos = getTileFromScreen(e.clientX, e.clientY);
          if (pos.x >= 0 && pos.x < GRID_W && pos.y >= 0 && pos.y < GRID_H) {
              const tile = gridRef.current[pos.y][pos.x];
              let type = tile.type;
              if (type === BuildingType.STRUCTURE_BODY && tile.masterX !== undefined) {
                  type = gridRef.current[tile.masterY!][tile.masterX!].type;
              }
              if (type !== BuildingType.NONE && type !== BuildingType.CORE && onSelectBuilding) {
                  onSelectBuilding(type);
              }
          }
          return;
      }

      // Right Click (Delete or Pan)
      if (e.button === 2) {
          if (selectedBuilding === BuildingType.NONE) {
             isDraggingCameraRef.current = true;
             lastMouseRef.current = { x: e.clientX, y: e.clientY };
          } else {
             // If tool selected, right click acts as delete/cancel
             isDeletingRef.current = true;
             const pos = getTileFromScreen(e.clientX, e.clientY);
             performBuild(pos.x, pos.y, BuildingType.DELETE, rotation);
          }
          return;
      }
      
      // Left Click
      if (e.button === 0) {
          if (selectedBuilding === BuildingType.NONE) {
              isDraggingCameraRef.current = true;
              lastMouseRef.current = { x: e.clientX, y: e.clientY };
          } else {
              // Instant Build
              isPaintingRef.current = true;
              const pos = getTileFromScreen(e.clientX, e.clientY);
              performBuild(pos.x, pos.y, selectedBuilding, rotation);
          }
      }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
      // Update Cursor Ghost Position
      const pos = getTileFromScreen(e.clientX, e.clientY);
      cursorRef.current = { x: pos.x, y: pos.y };

      if (isDraggingCameraRef.current) {
          const dx = e.clientX - lastMouseRef.current.x;
          const dy = e.clientY - lastMouseRef.current.y;
          cameraRef.current.x += dx;
          cameraRef.current.y += dy;
          lastMouseRef.current = { x: e.clientX, y: e.clientY };
      } else if (isPaintingRef.current) {
          performBuild(pos.x, pos.y, selectedBuilding, rotation);
      } else if (isDeletingRef.current) {
          performBuild(pos.x, pos.y, BuildingType.DELETE, rotation);
      }
  };

  const handleMouseUp = () => { 
      isDraggingCameraRef.current = false; 
      isPaintingRef.current = false;
      isDeletingRef.current = false;
  };

  // --- TOUCH INPUT (Keep slightly more deliberate for mobile) ---
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        touchDistRef.current = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
        isTouchPanningRef.current = true; 
        if (longPressTimeoutRef.current) clearTimeout(longPressTimeoutRef.current);
    } else if (e.touches.length === 1) {
        const t = e.touches[0];
        lastMouseRef.current = { x: t.clientX, y: t.clientY };
        touchStartRef.current = { x: t.clientX, y: t.clientY };
        
        // Update ghost cursor for touch too
        const pos = getTileFromScreen(t.clientX, t.clientY);
        cursorRef.current = { x: pos.x, y: pos.y };
        
        isTouchPanningRef.current = false;
        isLongPressModeRef.current = false;
        
        if (selectedBuilding === BuildingType.NONE) {
            isTouchPanningRef.current = true;
        } else {
            // For touch, we use the "PendingBuilds" system + Overlay to prevent accidental painting
            // OR we can use the hold-to-paint logic. 
            // Let's stick to the current "Add to Pending" logic for Touch to keep it safe,
            // but update the cursor immediately.
            longPressTimeoutRef.current = setTimeout(() => {
                isLongPressModeRef.current = true;
                handleTouchInteraction(t.clientX, t.clientY);
            }, 300);
        }
    }
  };

  const handleTouchInteraction = (sx: number, sy: number) => {
      // Touch uses the pending build system (ActionOverlay) for safety
      const pos = getTileFromScreen(sx, sy);
      if (pos.x < 0 || pos.x >= GRID_W || pos.y < 0 || pos.y >= GRID_H) return;
      
      setPendingBuilds(prev => {
          if (prev.some(p => p.x === pos.x && p.y === pos.y)) return prev;
          return [...prev, { x: pos.x, y: pos.y, rotation }];
      });
  };

  const handleTouchMove = (e: React.TouchEvent) => {
      if (e.touches.length === 2) {
          // Pinch Zoom code...
          const t1 = e.touches[0];
          const t2 = e.touches[1];
          const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
          const cx = (t1.clientX + t2.clientX) / 2;
          const cy = (t1.clientY + t2.clientY) / 2;
          
          if (touchDistRef.current > 0) {
              const delta = dist - touchDistRef.current;
              const { x, y, scale } = cameraRef.current;
              const newScale = Math.min(Math.max(0.2, scale + delta * 0.005), 3.0);
              const worldX = (cx - x) / scale;
              const worldY = (cy - y) / scale;
              cameraRef.current = { x: cx - worldX * newScale, y: cy - worldY * newScale, scale: newScale };
          }
          touchDistRef.current = dist;
      } else if (e.touches.length === 1) {
           const t = e.touches[0];
           
           // Update ghost
           const pos = getTileFromScreen(t.clientX, t.clientY);
           cursorRef.current = { x: pos.x, y: pos.y };
           
           if (isLongPressModeRef.current) {
               handleTouchInteraction(t.clientX, t.clientY);
               return;
           }

           const distMoved = Math.hypot(t.clientX - touchStartRef.current.x, t.clientY - touchStartRef.current.y);
           
           if (distMoved > 10 && !isLongPressModeRef.current) {
               if (longPressTimeoutRef.current) clearTimeout(longPressTimeoutRef.current);
               isTouchPanningRef.current = true;
           }

           if (isTouchPanningRef.current) {
               const dx = t.clientX - lastMouseRef.current.x;
               const dy = t.clientY - lastMouseRef.current.y;
               cameraRef.current.x += dx;
               cameraRef.current.y += dy;
               lastMouseRef.current = { x: t.clientX, y: t.clientY };
           }
      }
  };

  const handleTouchEnd = (e: React.TouchEvent) => { 
      if (longPressTimeoutRef.current) clearTimeout(longPressTimeoutRef.current);

      if (!isTouchPanningRef.current && !isLongPressModeRef.current && e.changedTouches.length > 0) {
          const t = e.changedTouches[0];
          handleTouchInteraction(t.clientX, t.clientY);
      }

      isDraggingCameraRef.current = false; 
      isPaintingRef.current = false;
      touchDistRef.current = 0; 
      isLongPressModeRef.current = false;
      isTouchPanningRef.current = false;
  };

  // Touch confirm logic (Same as before)
  const confirmAction = () => {
      // Re-use logic for touch confirms
      if (pendingBuilds.length === 0) return;
      pendingBuilds.forEach(p => performBuild(p.x, p.y, selectedBuilding, p.rotation));
      setPendingBuilds([]);
  };

  const cancelAction = () => {
      setPendingBuilds([]);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
      e.preventDefault();
  };

  const totalCost = pendingBuilds.length * (selectedBuilding !== BuildingType.DELETE ? COSTS[selectedBuilding] : 0);

  return (
    <>
        <canvas 
            ref={canvasRef}
            className="block touch-none cursor-crosshair" // Changed cursor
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
