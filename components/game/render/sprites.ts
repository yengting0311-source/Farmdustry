
import { BuildingType, Direction, ResourceType } from '../../../types';
import { TILE_SIZE, BUILDING_SIZES } from '../../../config/constants';

// Cache storage
const spriteCache: Partial<Record<string, HTMLCanvasElement>> = {};

const generateSpriteKey = (type: BuildingType, rotation: Direction, variant: number = 0) => {
    return `${type}-${rotation}-${variant}`;
};

// Helper to create a sized canvas
const verifyCtx = (width: number, height: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Failed to create sprite context');
    return { canvas, ctx };
};

export const getBuildingSprite = (type: BuildingType, rotation: Direction, variant: number = 0): HTMLCanvasElement | null => {
    const key = generateSpriteKey(type, rotation, variant);
    
    if (spriteCache[key]) {
        return spriteCache[key]!;
    }

    // Determine size
    const sizeInTiles = BUILDING_SIZES[type] || 1;
    const pxSize = sizeInTiles * TILE_SIZE;
    
    // Create new sprite
    const { canvas, ctx } = verifyCtx(pxSize, pxSize);
    const center = pxSize / 2;
    
    ctx.translate(center, center);

    // Apply Rotation for standard directional buildings
    if (type === BuildingType.CONVEYOR || type === BuildingType.DRILL || type === BuildingType.PUMP || type === BuildingType.CONDUIT) {
        switch(rotation) {
            case Direction.EAST: ctx.rotate(Math.PI / 2); break;
            case Direction.SOUTH: ctx.rotate(Math.PI); break;
            case Direction.WEST: ctx.rotate(-Math.PI / 2); break;
        }
    }

    // Helper sizes
    const s90 = TILE_SIZE * 0.9;
    const s75 = TILE_SIZE * 0.75;
    const s50 = TILE_SIZE * 0.5;
    const s25 = TILE_SIZE * 0.25;
    const s12 = TILE_SIZE * 0.125;

    // --- DRAWING LOGIC (Static parts only) ---
    
    if (type === BuildingType.WALL) {
        ctx.fillStyle = '#64748b'; 
        ctx.fillRect(-s90/2, -s90/2, s90, s90);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.strokeRect(-(s90-2)/2, -(s90-2)/2, s90-2, s90-2);
    } 
    else if (type === BuildingType.DRILL) {
        ctx.fillStyle = '#cbd5e1'; 
        ctx.fillRect(-s75/2, -s75/2, s75, s75);
        ctx.fillStyle = '#475569';
        ctx.fillRect(-s25/2, -s25/2, s25, s25);
        // Crosshair
        ctx.strokeStyle = '#475569';
        ctx.beginPath();
        ctx.moveTo(-s25, -s25); ctx.lineTo(s25, s25);
        ctx.moveTo(s25, -s25); ctx.lineTo(-s25, s25);
        ctx.stroke();
    }
    else if (type === BuildingType.CONVEYOR) {
        // Only the base track, arrows are dynamic usually, but let's cache the base
        ctx.fillStyle = '#334155';
        ctx.fillRect(-TILE_SIZE/2 + 1, -TILE_SIZE/2 + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        
        ctx.fillStyle = '#475569';
        const inset = 4;
        ctx.fillRect(-TILE_SIZE/2 + inset, -TILE_SIZE/2 + inset, TILE_SIZE - inset * 2, TILE_SIZE - inset * 2);
    }
    else if (type === BuildingType.CORE) {
        ctx.fillStyle = '#10b981'; 
        ctx.fillRect(-s75/2, -s75/2, s75, s75);
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2;
        ctx.strokeRect(-s75/2, -s75/2, s75, s75);
    }
    else if (type === BuildingType.PUMP) {
        ctx.fillStyle = '#1e3a8a'; 
        ctx.fillRect(-s75/2, -s75/2, s75, s75);
        // Spout
        ctx.fillStyle = '#93c5fd';
        ctx.beginPath();
        ctx.moveTo(-s12, -s25); ctx.lineTo(s12, -s25); ctx.lineTo(0, -s50);
        ctx.fill();
    }
    else if (type === BuildingType.GAS_TANK) {
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(-s90/2, -s90/2, s90, s90, 4);
        else ctx.rect(-s90/2, -s90/2, s90, s90);
        ctx.fill();
        // Glass shine
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fillRect(-s50/2, -s75/2, s50, s75);
    }
    else if (type === BuildingType.BATTERY) {
        const bw = s75;
        const bh = s90;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-bw/2, -bh/2, bw, bh);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.strokeRect(-bw/2, -bh/2, bw, bh);
        // Top terminal
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-s25, -bh/2 - 2, s50, 2);
    }
    else if (type === BuildingType.POWER_NODE) {
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.moveTo(0, -s50); ctx.lineTo(s12, s50); ctx.lineTo(-s12, s50);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(0, -s50, 2, 0, Math.PI*2);
        ctx.fill();
    }
    else if (type === BuildingType.COAL_GENERATOR) {
        // Ensure coordinate space is correct for 4x4
        // The context is translated to center of 4x4
        const pixSize = pxSize;
        
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(-pixSize/2 + 2, -pixSize/2 + 2, pixSize - 4, pixSize - 4);
        
        ctx.fillStyle = '#292524';
        ctx.fillRect(-pixSize/2 + 8, -pixSize/2 + 8, pixSize - 16, pixSize - 16);
        
        // Cold core (base state)
        ctx.fillStyle = '#0f0e0e';
        ctx.beginPath();
        ctx.arc(0, 0, pixSize * 0.15, 0, Math.PI*2);
        ctx.fill();
    }

    // Cache it
    spriteCache[key] = canvas;
    return canvas;
};
