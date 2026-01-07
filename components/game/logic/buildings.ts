
import { BuildingType, GameState, Item, Particle, ResourceType, Tile } from '../../../types';
import { BUILDING_STATS, DIRECTIONS, GRID_H, GRID_W } from '../../../config/constants';
import { createParticles, getEffectiveTile } from './utils';

export const updateBuildings = (
    now: number, 
    dt: number, 
    grid: Tile[][], 
    items: Item[], 
    particles: Particle[], 
    state: GameState,
    itemMap: Map<string, Item> // Receive the spatial map
) => {
    
    // 1. Calculate Power Capacity First
    let totalCapacity = 500; // Core Base Capacity
    for (let y = 0; y < GRID_H; y++) {
        for (let x = 0; x < GRID_W; x++) {
            if (grid[y][x].type === BuildingType.BATTERY) {
                totalCapacity += (BUILDING_STATS[BuildingType.BATTERY] as any).capacity || 0;
            }
        }
    }
    state.maxPower = totalCapacity;

    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const tile = grid[y][x];
        if (tile.type === BuildingType.NONE || tile.type === BuildingType.STRUCTURE_BODY) continue;

        // --- DRILLS (Solid Mining with Inventory) ---
        if (tile.type === BuildingType.DRILL && tile.resourceDrop) {
           if (tile.resourceDrop === ResourceType.WATER) continue; 

           const capacity = BUILDING_STATS[BuildingType.DRILL].capacity || 10;

           // A. Mining Phase: Fill Inventory
           if (tile.inventory < capacity) {
                if (now - (tile.lastMineTime || 0) > BUILDING_STATS[BuildingType.DRILL].mineSpeed!) {
                    tile.inventory++;
                    tile.lastMineTime = now;
                }
           }

           // B. Ejection Phase: Empty Inventory to Output
           if (tile.inventory > 0) {
               // Check if the output path (the tile itself where item spawns) is blocked by another item
               const selfKey = `${x},${y}`;
               
               if (!itemMap.has(selfKey)) {
                   const dir = DIRECTIONS[tile.rotation];
                   const tx = x + dir.dx;
                   const ty = y + dir.dy;
                   
                   if (tx >= 0 && tx < GRID_W && ty >= 0 && ty < GRID_H) {
                        const item: Item = {
                            id: Math.random().toString(),
                            x: x, 
                            y: y,
                            targetX: tx,
                            targetY: ty,
                            progress: 0,
                            resource: tile.resourceDrop
                        };
                        items.push(item);
                        
                        // IMPORTANT: Mark this space as occupied for the rest of this frame
                        itemMap.set(selfKey, item);
                        
                        tile.inventory--;
                   }
               }
           }
        }

        // --- PUMPS (Liquid Extraction) ---
        if (tile.type === BuildingType.PUMP && tile.resourceDrop === ResourceType.WATER) {
            const capacity = BUILDING_STATS[BuildingType.CONDUIT].capacity;
            
            if (tile.liquidAmount < capacity) {
                 if (now - (tile.lastMineTime || 0) > BUILDING_STATS[BuildingType.PUMP].mineSpeed!) {
                     tile.liquidAmount = Math.min(tile.liquidAmount + 1, capacity);
                     tile.liquidType = ResourceType.WATER;
                     tile.lastMineTime = now;
                 }
            }
        }

        // --- COAL GENERATOR LOGIC ---
        if (tile.type === BuildingType.COAL_GENERATOR) {
            if (tile.inventory > 0 && tile.liquidAmount >= 1 && tile.liquidType === ResourceType.WATER) {
                 if (now - (tile.lastMineTime || 0) > 1000) { 
                     
                     // Check if we have space for power
                     if (state.power < state.maxPower) {
                        tile.inventory--; 
                        tile.liquidAmount--; 
                        state.power = Math.min(state.power + 50, state.maxPower);
                     }
                     
                     let steamProduced = 5;
                     const size = 4;
                     
                     const pushSteam = (tx: number, ty: number) => {
                         if (steamProduced <= 0) return;
                         const neighbor = getEffectiveTile(grid, tx, ty);
                         if (!neighbor) return;
                         
                         if (neighbor.type === BuildingType.CONDUIT || neighbor.type === BuildingType.GAS_TANK) {
                             const cap = (BUILDING_STATS[neighbor.type] as any)?.capacity || 10;
                             if (neighbor.liquidAmount < cap) {
                                 if (neighbor.liquidAmount === 0 || neighbor.liquidType === ResourceType.STEAM) {
                                     neighbor.liquidType = ResourceType.STEAM;
                                     neighbor.liquidAmount += 1;
                                     steamProduced--;
                                 }
                             }
                         }
                     };

                     for(let i=0; i<size; i++) {
                         pushSteam(x - 1, y + i);
                         pushSteam(x + size, y + i);
                     }
                     for(let i=0; i<size; i++) {
                         pushSteam(x + i, y - 1);
                         pushSteam(x + i, y + size);
                     }

                     createParticles(particles, x + 1.5, y + 1.5, '#ffffff', 5);
                     tile.lastMineTime = now;
                 }
            }
        }

        // --- LIQUID/GAS FLOW ---
        if ((tile.type === BuildingType.PUMP || 
             tile.type === BuildingType.CONDUIT || 
             tile.type === BuildingType.GAS_TANK) && tile.liquidAmount > 0) {
            
            const isGas = tile.liquidType === ResourceType.STEAM;
            const flowRate = (BUILDING_STATS[BuildingType.CONDUIT].flowRate! * (dt / 16)) * (isGas ? 2 : 1); 
            
            let targetCoords: {x: number, y: number}[] = [];

            if (tile.type === BuildingType.GAS_TANK) {
                for(const d of DIRECTIONS) targetCoords.push({x: x+d.dx, y: y+d.dy});
            } else {
                const dir = DIRECTIONS[tile.rotation];
                targetCoords.push({x: x+dir.dx, y: y+dir.dy});
            }

            for (const tPos of targetCoords) {
                const targetTile = getEffectiveTile(grid, tPos.x, tPos.y);
                
                if (targetTile) {
                    const isConduit = targetTile.type === BuildingType.CONDUIT;
                    const isPump = targetTile.type === BuildingType.PUMP;
                    const isTank = targetTile.type === BuildingType.GAS_TANK;
                    const isGen = targetTile.type === BuildingType.COAL_GENERATOR;
                    const isCore = targetTile.type === BuildingType.CORE;

                    if (isConduit || isPump || isTank || isGen) {
                        if (isGen && tile.liquidType !== ResourceType.WATER) continue;

                        const targetCap = (BUILDING_STATS[targetTile.type] as any)?.capacity || 10;
                        const space = targetCap - targetTile.liquidAmount;
                        
                        if (targetTile.liquidAmount > 0 && targetTile.liquidType !== tile.liquidType) continue;

                        if (space > 0) {
                            const amountToMove = Math.min(tile.liquidAmount, space, flowRate);
                            if (amountToMove > 0.01) {
                                tile.liquidAmount -= amountToMove;
                                targetTile.liquidAmount += amountToMove;
                                targetTile.liquidType = tile.liquidType;
                            }
                        }
                    }
                    else if (isCore) {
                        const amountToMove = Math.min(tile.liquidAmount, flowRate);
                        if (amountToMove > 0.01) {
                            tile.liquidAmount -= amountToMove;
                            let val = 0.5; 
                            if (tile.liquidType === ResourceType.STEAM) val = 2; 
                            state.money += amountToMove * val;
                            
                            if (Math.random() < 0.1) {
                                createParticles(particles, tPos.x, tPos.y, tile.liquidType === ResourceType.STEAM ? '#fff' : '#3b82f6', 1);
                            }
                        }
                    }
                }
            }
        }
      }
    }
    
    // Clamp power at end of frame just in case
    state.power = Math.min(state.power, state.maxPower);
};
