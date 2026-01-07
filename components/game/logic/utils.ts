import { Particle, Tile, BuildingType } from '../../../types';
import { GRID_W, GRID_H } from '../../../config/constants';

export const createParticles = (particles: Particle[], x: number, y: number, color: string, count: number) => {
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

export const getEffectiveTile = (grid: Tile[][], x: number, y: number): Tile | null => {
    if (x < 0 || x >= GRID_W || y < 0 || y >= GRID_H) return null;
    const tile = grid[y][x];
    if (tile.type === BuildingType.STRUCTURE_BODY && tile.masterX !== undefined && tile.masterY !== undefined) {
        return grid[tile.masterY][tile.masterX];
    }
    return tile;
};