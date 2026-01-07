
import { BuildingType, Direction, Item, Particle, ResourceType, Tile } from '../../../types';
import { GRID_H, GRID_W, TILE_SIZE, BUILDING_SIZES, BUILDING_STATS, COSTS } from '../../../config/constants';
import { getBuildingSprite } from './sprites';

// Helper for manual rotation of points around (0,0)
const rotatePoint = (x: number, y: number, dir: Direction): {x: number, y: number} => {
    switch(dir) {
        case Direction.EAST: return {x: -y, y: x};
        case Direction.SOUTH: return {x: -x, y: -y};
        case Direction.WEST: return {x: y, y: -x};
        default: return {x, y};
    }
};

export const renderGame = (
    ctx: CanvasRenderingContext2D,
    bgCanvas: HTMLCanvasElement,
    grid: Tile[][],
    items: Item[],
    particles: Particle[],
    camera: { x: number, y: number, scale: number },
    canvasWidth: number,
    canvasHeight: number,
    selections: Array<{ x: number, y: number, rotation: Direction }>,
    selectedBuilding: BuildingType,
    currentRotation: Direction,
    powerRatio: number = 0,
    cursor: { x: number, y: number } | null = null,
    money: number = 0
) => {
    const { x: camX, y: camY, scale } = camera;
    const time = performance.now();

    // Clear Screen
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    ctx.save();
    
    // Apply Camera Transform
    ctx.translate(camX, camY);
    ctx.scale(scale, scale);

    // Culling Calculation
    const visibleMinX = Math.floor(-camX / scale / TILE_SIZE) - 1;
    const visibleMinY = Math.floor(-camY / scale / TILE_SIZE) - 1;
    const visibleMaxX = Math.floor((-camX + canvasWidth) / scale / TILE_SIZE) + 1;
    const visibleMaxY = Math.floor((-camY + canvasHeight) / scale / TILE_SIZE) + 1;

    // 1. Draw Cached Background
    ctx.drawImage(bgCanvas, 0, 0);

    // 2. Draw Buildings
    const nodes: Tile[] = [];

    // Pre-calculate common sizes
    const halfSize = TILE_SIZE / 2;
    const s90 = TILE_SIZE * 0.9;
    const s75 = TILE_SIZE * 0.75;
    const s50 = TILE_SIZE * 0.5;
    const s25 = TILE_SIZE * 0.25;
    const s12 = TILE_SIZE * 0.125;

    for (let y = Math.max(0, visibleMinY - 4); y < Math.min(GRID_H, visibleMaxY); y++) {
        for (let x = Math.max(0, visibleMinX - 4); x < Math.min(GRID_W, visibleMaxX); x++) {
            const tile = grid[y][x];
            if (tile.type === BuildingType.NONE || tile.type === BuildingType.STRUCTURE_BODY) continue;
            
            // Collect power nodes for later line drawing
            if (tile.type === BuildingType.POWER_NODE || tile.type === BuildingType.COAL_GENERATOR || tile.type === BuildingType.CORE || tile.type === BuildingType.BATTERY) {
                nodes.push(tile);
            }

            const px = tile.x * TILE_SIZE;
            const py = tile.y * TILE_SIZE;
            const cx = px + halfSize;
            const cy = py + halfSize;
            
            // --- SPRITE RENDERING (Optimized) ---
            const sprite = getBuildingSprite(tile.type, tile.rotation);
            if (sprite) {
                // Calculate draw position
                // For 1x1 buildings, sprite is TILE_SIZE. For NxN, it is N*TILE_SIZE.
                // The grid position (px, py) is top-left.
                ctx.drawImage(sprite, px, py);
            }

            // --- DYNAMIC OVERLAYS (Animations not cached) ---

            if (tile.type === BuildingType.CONVEYOR) {
                // Moving Indicators
                ctx.save();
                ctx.translate(cx, cy);
                // Rotate to match sprite logic
                switch(tile.rotation) {
                    case Direction.EAST: ctx.rotate(Math.PI / 2); break;
                    case Direction.SOUTH: ctx.rotate(Math.PI); break;
                    case Direction.WEST: ctx.rotate(-Math.PI / 2); break;
                }

                ctx.fillStyle = '#94a3b8';
                const speed = 0.05; 
                const offset = (time * speed) % (TILE_SIZE / 2); 
                const base1 = TILE_SIZE * 0.25; // Relative to top in rotated space which is -halfSize
                const base2 = TILE_SIZE * 0.75;

                // In local rotated space, conveyor moves "UP" visually (which is forward)
                // Actually, our sprite logic: standard orientation points NORTH.
                // Movement is along Y axis.
                const drawDot = (yPos: number) => {
                    ctx.fillRect(-1.5, -halfSize + yPos, 3, 3);
                };
                
                // Indicators loop 0 to TILE_SIZE. 
                // We want them to move "Up" (towards -Y).
                const y1 = (TILE_SIZE - (base1 + offset) % TILE_SIZE);
                const y2 = (TILE_SIZE - (base2 + offset) % TILE_SIZE);
                
                drawDot(y1);
                drawDot(y2);

                ctx.restore();
            }
            else if (tile.type === BuildingType.PUMP) {
                 // Pulse animation
                 ctx.save();
                 ctx.translate(cx, cy);
                 const pulse = Math.sin(time / 200) * 2;
                 const ps = s25 + pulse * 2;
                 ctx.fillStyle = '#60a5fa'; 
                 ctx.fillRect(-ps/2, -ps/2, ps, ps);
                 ctx.restore();
            }
            else if (tile.type === BuildingType.CONDUIT) {
                // Conduits are complex and dynamic, hard to sprite cache fully due to connectivity combinations.
                // Let's keep drawing them procedurally for now, or just cache the segments.
                // Drawing manually for Conduits is fine as they are simple rects.
                // ... (Copied Logic, simplified) ...
                // Re-implement simplified conduit draw on top of potential base? 
                // Actually, we didn't cache Conduit in sprites.ts yet?
                // Let's keep manual draw for Conduit to handle connectivity perfectly.
                
                const pipeW = 6;
                const pipeOffset = (TILE_SIZE - pipeW) / 2;
                const bw = pipeW + 2; 
                const bo = (TILE_SIZE - bw) / 2; 

                // Neighbor connections
                let n = tile.rotation === Direction.NORTH;
                let e = tile.rotation === Direction.EAST;
                let s = tile.rotation === Direction.SOUTH;
                let w = tile.rotation === Direction.WEST;
                
                // We re-calculate checks here. For max performance, connection state should be in Tile data, 
                // but for now this is okay.
                const check = (nx: number, ny: number, reqDir: Direction) => {
                     if (nx >= 0 && nx < GRID_W && ny >= 0 && ny < GRID_H) {
                         const nb = grid[ny][nx];
                         let type = nb.type;
                         if (type === BuildingType.STRUCTURE_BODY && nb.masterX !== undefined) {
                             type = grid[nb.masterY!][nb.masterX!].type;
                         }
                         return (type === BuildingType.CONDUIT || type === BuildingType.PUMP || type === BuildingType.GAS_TANK || type === BuildingType.COAL_GENERATOR) && 
                                (nb.type === BuildingType.CONDUIT ? nb.rotation === reqDir : true);
                     }
                     return false;
                };

                if (check(x, y - 1, Direction.SOUTH)) n = true;
                if (check(x + 1, y, Direction.WEST)) e = true;
                if (check(x, y + 1, Direction.NORTH)) s = true;
                if (check(x - 1, y, Direction.EAST)) w = true;

                // Base
                ctx.fillStyle = '#334155';
                ctx.fillRect(px + bo, py + bo, bw, bw); 
                if (n) ctx.fillRect(px + bo, py, bw, bo);
                if (s) ctx.fillRect(px + bo, py + bo + bw, bw, bo);
                if (w) ctx.fillRect(px, py + bo, bo, bw);
                if (e) ctx.fillRect(px + bo + bw, py + bo, bo, bw);

                // Liquid
                const hasLiquid = tile.liquidAmount > 0;
                ctx.fillStyle = !hasLiquid ? '#0f172a' : (tile.liquidType === ResourceType.STEAM ? '#e2e8f0' : '#3b82f6');
                ctx.fillRect(px + pipeOffset, py + pipeOffset, pipeW, pipeW); 
                if (n) ctx.fillRect(px + pipeOffset, py, pipeW, pipeOffset);
                if (s) ctx.fillRect(px + pipeOffset, py + pipeOffset + pipeW, pipeW, pipeOffset);
                if (w) ctx.fillRect(px, py + pipeOffset, pipeOffset, pipeW);
                if (e) ctx.fillRect(px + pipeOffset + pipeW, py + pipeOffset, pipeOffset, pipeW);

                if (hasLiquid) {
                    ctx.save();
                    ctx.translate(cx, cy);
                    // Flow Particles
                    ctx.fillStyle = tile.liquidType === ResourceType.STEAM ? '#ffffff' : '#93c5fd';
                    const flowSpeed = 0.04;
                    const offset = (time * flowSpeed) % TILE_SIZE;
                    const out = tile.rotation;
                    
                    for(let k=0; k<2; k++) {
                        const localOff = (offset + k * (TILE_SIZE/2)) % TILE_SIZE;
                        let dx = 0, dy = 0;
                        if (out === Direction.NORTH) dy = halfSize - localOff;
                        else if (out === Direction.EAST) dx = -halfSize + localOff;
                        else if (out === Direction.SOUTH) dy = -halfSize + localOff;
                        else dx = halfSize - localOff;
                        
                        ctx.fillRect(dx - 1, dy - 1, 2, 2);
                    }
                    ctx.restore();
                }
            }
            else if (tile.type === BuildingType.BATTERY) {
                // Battery Levels Overlay
                const bh = s90;
                const bars = 4;
                const barHeight = (bh - 8) / bars - 2;
                for (let i = 0; i < bars; i++) {
                    const isLit = powerRatio >= ((i + 1) / bars * 0.9); 
                    ctx.fillStyle = isLit ? '#10b981' : '#0f172a';
                    const barY = (cy + bh/2) - 4 - (i + 1) * (barHeight + 2);
                    ctx.fillRect(cx - s50/2, barY, s50, barHeight);
                }
            }
            else if (tile.type === BuildingType.GAS_TANK) {
                // Liquid Level
                if (tile.liquidAmount > 0) {
                     const h = s75 * (tile.liquidAmount / 100);
                     ctx.fillStyle = tile.liquidType === ResourceType.STEAM ? '#f1f5f9' : '#3b82f6';
                     ctx.fillRect(cx - s50/2, cy + s75/2 - h, s50, h);
                }
            }
            else if (tile.type === BuildingType.COAL_GENERATOR) {
                 const pixSize = TILE_SIZE * 4;
                 const mcx = px + pixSize / 2;
                 const mcy = py + pixSize / 2;
                 
                 // Burning Core Overlay
                 if (time - (tile.lastMineTime || 0) < 1100) {
                     ctx.fillStyle = `rgba(249, 115, 22, ${Math.random() * 0.2 + 0.8})`; 
                     ctx.beginPath();
                     ctx.arc(mcx, mcy, pixSize * 0.2, 0, Math.PI*2);
                     ctx.fill();
                 }

                 // Bars
                 const waterH = (tile.liquidAmount / 50) * (pixSize * 0.8);
                 ctx.fillStyle = '#1e3a8a';
                 ctx.fillRect(mcx - pixSize/2 + 4, mcy + pixSize/2 - 4 - (pixSize*0.8), 6, pixSize*0.8);
                 ctx.fillStyle = '#3b82f6';
                 ctx.fillRect(mcx - pixSize/2 + 4, mcy + pixSize/2 - 4 - waterH, 6, waterH);

                 const coalH = (tile.inventory / 50) * (pixSize * 0.8);
                 ctx.fillStyle = '#0f0e0e';
                 ctx.fillRect(mcx + pixSize/2 - 10, mcy + pixSize/2 - 4 - (pixSize*0.8), 6, pixSize*0.8);
                 ctx.fillStyle = '#f59e0b';
                 ctx.fillRect(mcx + pixSize/2 - 10, mcy + pixSize/2 - 4 - coalH, 6, coalH);
            }
        }
    }

    // 3. Power Lines
    if (nodes.length > 0) {
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.4)';
        ctx.beginPath();
        for (let i = 0; i < nodes.length; i++) {
            const n1 = nodes[i];
            const size1 = BUILDING_SIZES[n1.type] || 1;
            for (let j = i + 1; j < nodes.length; j++) {
                const n2 = nodes[j];
                const dx = n1.x - n2.x;
                const dy = n1.y - n2.y;
                if (dx*dx + dy*dy <= 80) { 
                     const dist = Math.hypot(dx, dy);
                     const range = (BUILDING_STATS[n1.type] as any)?.range || (BUILDING_STATS[n2.type] as any)?.range || 6;
                     if (dist <= range) {
                        const size2 = BUILDING_SIZES[n2.type] || 1;
                        ctx.moveTo(n1.x * TILE_SIZE + (size1 * TILE_SIZE)/2, n1.y * TILE_SIZE + (size1 * TILE_SIZE)/2);
                        ctx.lineTo(n2.x * TILE_SIZE + (size2 * TILE_SIZE)/2, n2.y * TILE_SIZE + (size2 * TILE_SIZE)/2);
                     }
                }
            }
        }
        ctx.stroke();
    }

    // 4. Batch Render Items (No changes needed, already fairly optimized)
    const itemRadius = TILE_SIZE * 0.15;
    const drawItems = (resType: ResourceType, color: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        let drawn = false;
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            if (item.resource !== resType) continue;
            const x = item.x + (item.targetX - item.x) * item.progress;
            const y = item.y + (item.targetY - item.y) * item.progress;
            if (x < visibleMinX || x > visibleMaxX || y < visibleMinY || y > visibleMaxY) continue;
            const px = x * TILE_SIZE + TILE_SIZE / 2;
            const py = y * TILE_SIZE + TILE_SIZE / 2;
            ctx.moveTo(px + itemRadius, py);
            ctx.arc(px, py, itemRadius, 0, Math.PI * 2);
            drawn = true;
        }
        if (drawn) ctx.fill();
    };
    drawItems(ResourceType.IRON, '#cbd5e1');
    drawItems(ResourceType.COAL, '#1e293b');
    drawItems(ResourceType.COPPER, '#d97706');

    // 5. Particles
    if (particles.length > 0) {
        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            if (p.x < visibleMinX || p.x > visibleMaxX || p.y < visibleMinY || p.y > visibleMaxY) continue;
            const px = p.x * TILE_SIZE + TILE_SIZE / 2;
            const py = p.y * TILE_SIZE + TILE_SIZE / 2;
            
            ctx.globalAlpha = Math.min(1, p.life / 500);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(px, py, p.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1.0;
    }

    // 6. Ghost Rendering
    const ghostsToRender = [...selections];
    if (cursor && selectedBuilding !== BuildingType.NONE && !selections.some(s => s.x === cursor.x && s.y === cursor.y)) {
        ghostsToRender.push({ x: cursor.x, y: cursor.y, rotation: currentRotation });
    }

    if (ghostsToRender.length > 0) {
        const cost = COSTS[selectedBuilding] || 0;
        
        ghostsToRender.forEach(sel => {
            const {x, y, rotation} = sel;
            const size = BUILDING_SIZES[selectedBuilding] || 1;

            if (x < visibleMinX - size || x > visibleMaxX || y < visibleMinY - size || y > visibleMaxY) return;

            const px = x * TILE_SIZE;
            const py = y * TILE_SIZE;

            if (selectedBuilding === BuildingType.DELETE) {
                 const inset = TILE_SIZE * 0.1;
                 const pulse = Math.sin(performance.now() / 150) * 0.2 + 0.8;
                 ctx.strokeStyle = `rgba(239, 68, 68, ${pulse})`; 
                 ctx.lineWidth = 2;
                 ctx.setLineDash([4, 4]); 
                 ctx.strokeRect(px + inset, py + inset, TILE_SIZE - inset*2, TILE_SIZE - inset*2);
                 ctx.setLineDash([]); 

                 ctx.beginPath();
                 ctx.moveTo(px + inset, py + inset);
                 ctx.lineTo(px + TILE_SIZE - inset, py + TILE_SIZE - inset);
                 ctx.moveTo(px + TILE_SIZE - inset, py + inset);
                 ctx.lineTo(px + inset, py + TILE_SIZE - inset);
                 ctx.stroke();
            } else {
                let isValid = true;
                if (x < 0 || y < 0 || x + size > GRID_W || y + size > GRID_H) isValid = false;
                else {
                    for(let dy=0; dy<size; dy++) {
                        for(let dx=0; dx<size; dx++) {
                            const t = grid[y+dy]?.[x+dx];
                            if(!t || t.type !== BuildingType.NONE) isValid = false;
                        }
                    }
                }
                if (money < cost) isValid = false;

                const renderSize = TILE_SIZE * size;
                const pulse = Math.sin(performance.now() / 200) * 0.1 + 0.4;
                
                if (isValid) {
                    ctx.fillStyle = `rgba(16, 185, 129, ${pulse})`; 
                    ctx.strokeStyle = `rgba(16, 185, 129, 0.8)`;
                } else {
                    ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`; 
                    ctx.strokeStyle = `rgba(239, 68, 68, 0.8)`;
                }

                ctx.fillRect(px, py, renderSize, renderSize);
                ctx.lineWidth = 1;
                ctx.strokeRect(px, py, renderSize, renderSize);
                
                // Draw sprite ghost lightly
                ctx.globalAlpha = 0.5;
                const sprite = getBuildingSprite(selectedBuilding, rotation);
                if (sprite) ctx.drawImage(sprite, px, py);
                ctx.globalAlpha = 1.0;
            }
        });
    }

    ctx.restore(); 
};
