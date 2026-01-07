
import { GameState, Item, Particle, Tile } from '../../../types';
import { updateBuildings } from './buildings';
import { updateItems } from './items';
import { updateParticles } from './particles';

export { createParticles } from './utils';

export const updateGameLogic = (
    dt: number,
    grid: Tile[][],
    items: Item[],
    particles: Particle[],
    state: GameState,
    itemMap: Map<string, Item> // Receive reusable map
) => {
    const now = performance.now();

    // 0. Build Spatial Map for Items (Reuse existing map instance)
    // The map should have been cleared by the caller (GameCanvas)
    
    items.forEach(item => {
        // Reserve current tile
        itemMap.set(`${item.x},${item.y}`, item);
        // Reserve target tile if moving
        if (item.x !== item.targetX || item.y !== item.targetY) {
            itemMap.set(`${item.targetX},${item.targetY}`, item);
        }
    });

    updateBuildings(now, dt, grid, items, particles, state, itemMap);
    updateItems(dt, grid, items, particles, state, itemMap);
    updateParticles(dt, particles);
};
