
import { BuildingType, GameState, Item, Particle, ResourceType, Tile } from '../../../types';
import { BUILDING_STATS, DIRECTIONS, GRID_H, GRID_W } from '../../../config/constants';
import { createParticles, getEffectiveTile } from './utils';

export const updateItems = (
    dt: number, 
    grid: Tile[][], 
    items: Item[], 
    particles: Particle[], 
    state: GameState,
    itemMap: Map<string, Item> // Receive map
) => {
    // Note: Map is built in index.ts and passed down. 
    // We assume it's up to date with items currently on the field + newly spawned ones from updateBuildings.

    for (let i = items.length - 1; i >= 0; i--) {
        const item = items[i];
        
        const speed = 0.05 * (dt / 16); 
        
        // If moving, advance progress
        if (item.x !== item.targetX || item.y !== item.targetY) {
            item.progress += speed;
        }

        // Check if arrived or waiting for path
        if (item.progress >= 1 || (item.x === item.targetX && item.y === item.targetY)) {
            
            // 1. Finalize arrival
            if (item.progress >= 1) {
                // Clear old position from map (optional for logic but good for correctness if we reused map)
                // Actually we just update coordinates
                item.x = item.targetX;
                item.y = item.targetY;
                item.progress = 0;
            }

            // 2. Out of bounds check
            if (item.y < 0 || item.y >= GRID_H || item.x < 0 || item.x >= GRID_W) {
                 items.splice(i, 1);
                 continue;
            }

            const currentTile = getEffectiveTile(grid, item.x, item.y);
            if (!currentTile) {
                 items.splice(i, 1);
                 continue;
            }

            // Entering Core (Sink)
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
            
            // Enter Coal Generator (Consumer)
            if (currentTile.type === BuildingType.COAL_GENERATOR && item.resource === ResourceType.COAL) {
                const cap = (BUILDING_STATS[BuildingType.COAL_GENERATOR] as any).capacity || 20;
                if (currentTile.inventory < cap) {
                    currentTile.inventory++;
                    items.splice(i, 1);
                    continue;
                }
                // If full, queue on the tile (fall through to movement logic)
            }

            // Decide Next Move
            let nextX = item.x;
            let nextY = item.y;
            let canMove = false;

            if (currentTile.type === BuildingType.CONVEYOR) {
                const dir = DIRECTIONS[currentTile.rotation];
                nextX = item.x + dir.dx;
                nextY = item.y + dir.dy;
                
                // Check Bounds
                if (nextX >= 0 && nextX < GRID_W && nextY >= 0 && nextY < GRID_H) {
                    const nextTile = getEffectiveTile(grid, nextX, nextY);
                    
                    if (nextTile) {
                         // Check if next tile is a valid acceptor (Conveyor or Machine input)
                         const isAcceptor = 
                            nextTile.type === BuildingType.CONVEYOR || 
                            nextTile.type === BuildingType.CORE ||
                            (nextTile.type === BuildingType.COAL_GENERATOR && item.resource === ResourceType.COAL);

                         if (isAcceptor) {
                             // Check for Collision (is tile occupied?)
                             const occupant = itemMap.get(`${nextX},${nextY}`);
                             if (!occupant || occupant === item) {
                                 canMove = true;
                             }
                         }
                    }
                }
            } 

            // Apply Move or Stop
            if (canMove) {
                item.targetX = nextX;
                item.targetY = nextY;
                // Reserve next tile for subsequent items in this frame
                itemMap.set(`${nextX},${nextY}`, item);
            } else {
                // Stop/Queue
                item.targetX = item.x;
                item.targetY = item.y;
                item.progress = 0;
            }
        }
    }
};
