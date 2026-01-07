import { BuildingType, GameState, Item, Particle, ResourceType, Tile } from '../../types';
import { BUILDING_STATS, DIRECTIONS, GRID_H, GRID_W } from '../../config/constants';

// Helper to create particles
const createParticles = (particles: Particle[], x: number, y: number, color: string, count: number) => {
    for(let i=0; i<count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 0.1;
        particles.push({
            id: Math.random().toString(),
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 500 + Math.random() * 500,
            color,
            size: Math.random() * 3 + 1
        });
    }
};

// Helper to get actual functional tile from a potential body tile
const getEffectiveTile = (grid: Tile[][], x: number, y: number): Tile | null => {
    if (x < 0 || x >= GRID_W || y < 0 || y >= GRID_H) return null;
    const tile = grid[y][x];
    if (tile.type === BuildingType.STRUCTURE_BODY && tile.masterX !== undefined && tile.masterY !== undefined) {
        return grid[tile.masterY][tile.masterX];
    }
    return tile;
};

export const updateGameLogic = (
    dt: number,
    grid: Tile[][],
    items: Item[],
    particles: Particle[],
    state: GameState
) => {
    const now = performance.now();

    // 1. Buildings Logic (Extraction & Flow)
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const tile = grid[y][x];
        if (tile.type === BuildingType.NONE || tile.type === BuildingType.STRUCTURE_BODY) continue;

        // --- DRILLS (Solid Mining) ---
        if (tile.type === BuildingType.DRILL && tile.resourceDrop) {
           if (tile.resourceDrop === ResourceType.WATER) continue; // Drills can't mine water

           if (now - (tile.lastMineTime || 0) > BUILDING_STATS[BuildingType.DRILL].mineSpeed!) {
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
                tile.lastMineTime = now;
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
            // Needs Coal (Inventory) + Water (Liquid)
            const stats = BUILDING_STATS[BuildingType.COAL_GENERATOR];
            
            // Generate Power & Steam
            if (tile.inventory > 0 && tile.liquidAmount >= 1 && tile.liquidType === ResourceType.WATER) {
                // Check if ready to generate (tick)
                 if (now - (tile.lastMineTime || 0) > 1000) { // 1 sec per burn
                     tile.inventory--; // Consume Coal
                     tile.liquidAmount--; // Consume Water
                     
                     // Produce Power
                     state.power += 50; 
                     
                     // Try to push 5 units of Steam to neighbors
                     // Generator is 4x4. Neighbors are all around it.
                     // For simplicity, we just scan immediate vicinity of master, or better, loop edges.
                     // For game jam simplicity: Push steam to ANY connected pipe adjacent to the 4x4 area.
                     // A bit expensive to calculate perimeter. 
                     // Simple approach: Push to connected pipes at Master's location + neighbors handled by regular flow?
                     // No, "Regular Flow" below only checks from Master tile.
                     // Let's rely on pipes extracting from the generator?
                     // Or force push from Master's immediate neighbors (top-left).
                     // Ideally we want output ports.
                     
                     // Hack: Just convert internal liquid buffer to Steam? No, it needs Water input.
                     // Let's try to push to (x-1, y) (x+4, y) etc.
                     // Just try pushing to adjacent tile of Master for now. 
                     // Users must connect pipe to Top-Left for Steam output? That's confusing.
                     
                     // Improved: Scan the 4x4 perimeter for Conduits/Tanks
                     let steamProduced = 5;
                     const size = 4;
                     
                     // Helper to push steam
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

                     // Check Left & Right Edges
                     for(let i=0; i<size; i++) {
                         pushSteam(x - 1, y + i);
                         pushSteam(x + size, y + i);
                     }
                     // Check Top & Bottom Edges
                     for(let i=0; i<size; i++) {
                         pushSteam(x + i, y - 1);
                         pushSteam(x + i, y + size);
                     }

                     createParticles(particles, x + 1.5, y + 1.5, '#ffffff', 5); // Steam particles center
                     tile.lastMineTime = now;
                 }
            }
        }

        // --- LIQUID/GAS FLOW (Pumps, Conduits, Tanks, Generators) ---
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
                // Resolve Multiblock targets
                const targetTile = getEffectiveTile(grid, tPos.x, tPos.y);
                
                if (targetTile) {
                    const isConduit = targetTile.type === BuildingType.CONDUIT;
                    const isPump = targetTile.type === BuildingType.PUMP;
                    const isTank = targetTile.type === BuildingType.GAS_TANK;
                    const isGen = targetTile.type === BuildingType.COAL_GENERATOR;
                    const isCore = targetTile.type === BuildingType.CORE;

                    if (isConduit || isPump || isTank || isGen) {
                        // Generators only accept WATER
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

    // 2. Items (Conveyor Logic)
    for (let i = items.length - 1; i >= 0; i--) {
        const item = items[i];
        
        const speed = 0.05 * (dt / 16); 
        item.progress += speed;

        if (item.progress >= 1) {
            item.x = item.targetX;
            item.y = item.targetY;
            item.progress = 0;

            if (item.y < 0 || item.y >= GRID_H || item.x < 0 || item.x >= GRID_W) {
                 items.splice(i, 1);
                 continue;
            }

            // Resolve actual tile (in case dropped into a body part)
            const currentTile = getEffectiveTile(grid, item.x, item.y);
            if (!currentTile) {
                 items.splice(i, 1);
                 continue;
            }

            // Item entering a Building Inventory (Core or Generator)
            if (currentTile.type === BuildingType.CORE) {
                let value = 1;
                let color = '#d97706'; 

                if (item.resource === ResourceType.IRON) {
                    value = 5;
                    color = '#cbd5e1';
                } else if (item.resource === ResourceType.COAL) {
                    value = 2; 
                    color = '#1e293b';
                }

                state.money += value;
                state.score += 1;
                
                createParticles(particles, item.x, item.y, color, 2);
                items.splice(i, 1);
                continue;
            }
            
            // Enter Coal Generator
            if (currentTile.type === BuildingType.COAL_GENERATOR && item.resource === ResourceType.COAL) {
                if (currentTile.inventory < (BUILDING_STATS[BuildingType.COAL_GENERATOR].capacity || 20)) {
                    currentTile.inventory++;
                    items.splice(i, 1);
                    continue;
                }
            }

            // Conveyor Movement
            if (currentTile.type === BuildingType.CONVEYOR) {
                const dir = DIRECTIONS[currentTile.rotation];
                item.targetX = item.x + dir.dx;
                item.targetY = item.y + dir.dy;
                
                 if (item.targetX < 0 || item.targetX >= GRID_W || item.targetY < 0 || item.targetY >= GRID_H) {
                     items.splice(i, 1);
                 }
            } else {
                 items.splice(i, 1);
            }
        }
    }

    // 3. Particles
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
    }
};

export { createParticles };