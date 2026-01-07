import { BuildingType, Direction, Item, Particle, ResourceType, Tile } from '../../types';
import { GRID_H, GRID_W, TILE_SIZE, BUILDING_SIZES } from '../../config/constants';
import { BUILDING_STATS } from '../../config/constants';

export const renderStaticMap = (grid: Tile[][]): HTMLCanvasElement => {
    const bgCanvas = document.createElement('canvas');
    bgCanvas.width = GRID_W * TILE_SIZE;
    bgCanvas.height = GRID_H * TILE_SIZE;
    const bgCtx = bgCanvas.getContext('2d');
    
    if (bgCtx) {
        bgCtx.fillStyle = '#0f172a';
        bgCtx.fillRect(0, 0, bgCanvas.width, bgCanvas.height);

        grid.forEach(row => {
            row.forEach(tile => {
                const px = tile.x * TILE_SIZE;
                const py = tile.y * TILE_SIZE;

                // Grid Lines
                bgCtx.strokeStyle = '#1e293b'; 
                bgCtx.lineWidth = 1;
                bgCtx.strokeRect(px, py, TILE_SIZE, TILE_SIZE);

                // Resources
                if (tile.resourceDrop) {
                    // Background Color
                    if (tile.resourceDrop === ResourceType.COPPER) bgCtx.fillStyle = '#27272a';
                    else if (tile.resourceDrop === ResourceType.IRON) bgCtx.fillStyle = '#334155';
                    else if (tile.resourceDrop === ResourceType.COAL) bgCtx.fillStyle = '#020617';
                    else if (tile.resourceDrop === ResourceType.WATER) bgCtx.fillStyle = '#0369a1';
                    
                    bgCtx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

                    const seed = Math.sin(tile.x * 12.9898 + tile.y * 78.233) * 43758.5453;
                    
                    // Special Rendering for Water
                    if (tile.resourceDrop === ResourceType.WATER) {
                        bgCtx.fillStyle = '#0ea5e9'; // Lighter blue
                        const w = TILE_SIZE;
                        const h = TILE_SIZE;
                        
                        // Simple wave pattern static
                        bgCtx.globalAlpha = 0.5;
                        bgCtx.beginPath();
                        bgCtx.arc(px + w * 0.3, py + h * 0.3, w * 0.2, 0, Math.PI * 2);
                        bgCtx.fill();
                        bgCtx.beginPath();
                        bgCtx.arc(px + w * 0.7, py + h * 0.7, w * 0.15, 0, Math.PI * 2);
                        bgCtx.fill();
                        bgCtx.globalAlpha = 1.0;
                        return; // Skip shard rendering for water
                    }

                    // Shard Rendering for Minerals
                    const numShards = 3 + Math.floor(Math.abs(seed) % 3);

                    for (let i = 0; i < numShards; i++) {
                        const s1 = Math.sin(seed + i);
                        const s2 = Math.cos(seed + i * 1.5);
                        
                        const cx = px + (0.5 + s1 * 0.3) * TILE_SIZE;
                        const cy = py + (0.5 + s2 * 0.3) * TILE_SIZE;
                        const size = (0.15 + Math.abs(s1) * 0.1) * TILE_SIZE;

                        let colorDark, colorMid, colorLight;
                        if (tile.resourceDrop === ResourceType.COPPER) {
                             colorDark = '#b45309';
                             colorMid = '#d97706';
                             colorLight = '#fbbf24';
                        } else if (tile.resourceDrop === ResourceType.IRON) {
                             colorDark = '#475569';
                             colorMid = '#94a3b8';
                             colorLight = '#cbd5e1';
                        } else if (tile.resourceDrop === ResourceType.COAL) {
                             colorDark = '#0f172a';
                             colorMid = '#1e293b';
                             colorLight = '#334155';
                        } else {
                             // Fallback
                             colorDark = '#000'; colorMid = '#333'; colorLight = '#666';
                        }

                        bgCtx.beginPath();
                        bgCtx.moveTo(cx, cy - size);
                        bgCtx.lineTo(cx + size * 0.8, cy);
                        bgCtx.lineTo(cx, cy + size);
                        bgCtx.lineTo(cx - size * 0.8, cy);
                        bgCtx.closePath();
                        bgCtx.fillStyle = colorDark; 
                        bgCtx.fill();

                        bgCtx.beginPath();
                        bgCtx.moveTo(cx, cy - size * 0.7);
                        bgCtx.lineTo(cx + size * 0.6, cy);
                        bgCtx.lineTo(cx, cy + size * 0.7);
                        bgCtx.lineTo(cx - size * 0.6, cy);
                        bgCtx.closePath();
                        bgCtx.fillStyle = colorMid; 
                        bgCtx.fill();
                        
                        bgCtx.fillStyle = colorLight; 
                        bgCtx.beginPath();
                        bgCtx.arc(cx - size * 0.2, cy - size * 0.2, size * 0.15, 0, Math.PI*2);
                        bgCtx.fill();
                    }
                }
            });
        });
    }
    return bgCanvas;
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
    currentRotation: Direction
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

    for (let y = Math.max(0, visibleMinY - 4); y < Math.min(GRID_H, visibleMaxY); y++) {
        for (let x = Math.max(0, visibleMinX - 4); x < Math.min(GRID_W, visibleMaxX); x++) {
            const tile = grid[y][x];
            if (tile.type === BuildingType.NONE || tile.type === BuildingType.STRUCTURE_BODY) continue;
            
            if (tile.type === BuildingType.POWER_NODE || tile.type === BuildingType.COAL_GENERATOR || tile.type === BuildingType.CORE) {
                nodes.push(tile);
            }

            const cx = tile.x * TILE_SIZE + TILE_SIZE / 2;
            const cy = tile.y * TILE_SIZE + TILE_SIZE / 2;

            ctx.save();
            ctx.translate(cx, cy);
            
            const s90 = TILE_SIZE * 0.9;
            const s75 = TILE_SIZE * 0.75;
            const s50 = TILE_SIZE * 0.5;
            const s25 = TILE_SIZE * 0.25;
            const s12 = TILE_SIZE * 0.125;
            
            // Rotation Transform
            if (tile.type === BuildingType.CONVEYOR || 
                tile.type === BuildingType.DRILL || 
                tile.type === BuildingType.PUMP) {
                switch(tile.rotation) {
                    case Direction.EAST: ctx.rotate(Math.PI / 2); break;
                    case Direction.SOUTH: ctx.rotate(Math.PI); break;
                    case Direction.WEST: ctx.rotate(-Math.PI / 2); break;
                }
            }

            if (tile.type === BuildingType.CORE) {
                ctx.fillStyle = '#10b981'; 
                ctx.fillRect(-s75/2, -s75/2, s75, s75);
                ctx.strokeStyle = '#34d399';
                ctx.lineWidth = 2;
                ctx.strokeRect(-s75/2, -s75/2, s75, s75);
            } else if (tile.type === BuildingType.WALL) {
                ctx.fillStyle = '#64748b'; 
                ctx.fillRect(-s90/2, -s90/2, s90, s90);
                ctx.strokeStyle = '#94a3b8';
                ctx.lineWidth = 2;
                ctx.strokeRect(-(s90-2)/2, -(s90-2)/2, s90-2, s90-2);
            } else if (tile.type === BuildingType.DRILL) {
                ctx.fillStyle = '#cbd5e1'; 
                ctx.fillRect(-s75/2, -s75/2, s75, s75);
                ctx.fillStyle = '#475569';
                ctx.fillRect(-s25/2, -s25/2, s25, s25);
                ctx.strokeStyle = '#475569';
                ctx.beginPath();
                ctx.moveTo(-s25, -s25); ctx.lineTo(s25, s25);
                ctx.moveTo(s25, -s25); ctx.lineTo(-s25, s25);
                ctx.stroke();
            } else if (tile.type === BuildingType.PUMP) {
                ctx.fillStyle = '#1e3a8a'; 
                ctx.fillRect(-s75/2, -s75/2, s75, s75);
                const pulse = Math.sin(time / 200) * 2;
                ctx.fillStyle = '#60a5fa'; 
                ctx.fillRect(-s25/2 - pulse, -s25/2 - pulse, s25 + pulse*2, s25 + pulse*2);
                ctx.fillStyle = '#93c5fd';
                ctx.beginPath();
                ctx.moveTo(-s12, -s25); ctx.lineTo(s12, -s25); ctx.lineTo(0, -s50);
                ctx.fill();
            } else if (tile.type === BuildingType.CONVEYOR) {
                ctx.fillStyle = '#334155';
                ctx.fillRect(-s90/2, -s90/2, s90, s90);
                ctx.fillStyle = '#94a3b8';
                const offset = (time % 500) / 500 * s50 - s25;
                ctx.beginPath();
                ctx.moveTo(-s12, s12 - offset); ctx.lineTo(0, -s12 - offset); ctx.lineTo(s12, s12 - offset);
                ctx.fill();
            } else if (tile.type === BuildingType.GAS_TANK) {
                ctx.fillStyle = '#475569';
                ctx.beginPath();
                ctx.roundRect(-s90/2, -s90/2, s90, s90, 4);
                ctx.fill();
                
                // Liquid Level Indicator
                if (tile.liquidAmount > 0) {
                     const cap = 100;
                     const pct = tile.liquidAmount / cap;
                     const h = s75 * pct;
                     
                     ctx.fillStyle = tile.liquidType === ResourceType.STEAM ? '#f1f5f9' : '#3b82f6';
                     ctx.fillRect(-s50/2, s75/2 - h, s50, h);
                }
                
                // Glass shine
                ctx.fillStyle = 'rgba(255,255,255,0.1)';
                ctx.fillRect(-s50/2, -s75/2, s50, s75);
                
            } else if (tile.type === BuildingType.COAL_GENERATOR) {
                // Draw 4x4
                const size = 4;
                const pixSize = TILE_SIZE * size;
                const offset = (pixSize / 2) - (TILE_SIZE / 2); // Shift because we are centered on Top-Left tile currently
                
                ctx.translate(offset, offset);
                
                ctx.fillStyle = '#1c1917'; // Stone-900
                ctx.fillRect(-pixSize/2 + 2, -pixSize/2 + 2, pixSize - 4, pixSize - 4);
                
                // Structure Details
                ctx.fillStyle = '#292524';
                ctx.fillRect(-pixSize/2 + 8, -pixSize/2 + 8, pixSize - 16, pixSize - 16);

                // Burning animation (Central Core)
                if (time - (tile.lastMineTime || 0) < 1100) {
                     ctx.fillStyle = `rgba(249, 115, 22, ${Math.random() * 0.2 + 0.8})`; 
                     ctx.beginPath();
                     ctx.arc(0, 0, pixSize * 0.2, 0, Math.PI*2);
                     ctx.fill();
                } else {
                     ctx.fillStyle = '#0f0e0e';
                     ctx.beginPath();
                     ctx.arc(0, 0, pixSize * 0.15, 0, Math.PI*2);
                     ctx.fill();
                }

                // Inventory/Water indicators
                // Water Bar
                const waterH = (tile.liquidAmount / 50) * (pixSize * 0.8);
                ctx.fillStyle = '#1e3a8a';
                ctx.fillRect(-pixSize/2 + 4, pixSize/2 - 4 - (pixSize*0.8), 6, pixSize*0.8);
                ctx.fillStyle = '#3b82f6';
                ctx.fillRect(-pixSize/2 + 4, pixSize/2 - 4 - waterH, 6, waterH);

                // Coal Bar
                const coalH = (tile.inventory / 50) * (pixSize * 0.8);
                ctx.fillStyle = '#0f0e0e';
                ctx.fillRect(pixSize/2 - 10, pixSize/2 - 4 - (pixSize*0.8), 6, pixSize*0.8);
                ctx.fillStyle = '#f59e0b'; // Coal represented as heat/energy potential
                ctx.fillRect(pixSize/2 - 10, pixSize/2 - 4 - coalH, 6, coalH);

            } else if (tile.type === BuildingType.POWER_NODE) {
                ctx.fillStyle = '#eab308'; // Yellow-500
                ctx.beginPath();
                ctx.moveTo(0, -s50); ctx.lineTo(s12, s50); ctx.lineTo(-s12, s50);
                ctx.fill();
                
                // Light
                ctx.fillStyle = '#fef08a';
                ctx.beginPath();
                ctx.arc(0, -s50, 2, 0, Math.PI*2);
                ctx.fill();
            } else if (tile.type === BuildingType.CONDUIT) {
                // ... Existing Conduit Code ...
                const pipeWidth = TILE_SIZE * 0.35;
                const borderW = pipeWidth + 4;
                const halfSize = TILE_SIZE / 2;
                
                const conns = [false, false, false, false];
                conns[tile.rotation] = true; 

                // Check neighbors including parts of large structures
                const check = (nx: number, ny: number, reqDir: Direction) => {
                    if (nx >= 0 && nx < GRID_W && ny >= 0 && ny < GRID_H) {
                         const n = grid[ny][nx];
                         
                         // Resolve Structure Body
                         let type = n.type;
                         if (type === BuildingType.STRUCTURE_BODY && n.masterX !== undefined) {
                             type = grid[n.masterY!][n.masterX!].type;
                         }

                         return (type === BuildingType.CONDUIT || 
                                 type === BuildingType.PUMP || 
                                 type === BuildingType.GAS_TANK || 
                                 type === BuildingType.COAL_GENERATOR 
                                ) && (n.type === BuildingType.CONDUIT ? n.rotation === reqDir : true);
                    }
                    return false;
                };

                // North
                if (check(tile.x, tile.y - 1, Direction.SOUTH)) conns[0] = true;
                // East
                if (check(tile.x + 1, tile.y, Direction.WEST)) conns[1] = true;
                // South
                if (check(tile.x, tile.y + 1, Direction.NORTH)) conns[2] = true;
                // West
                if (check(tile.x - 1, tile.y, Direction.EAST)) conns[3] = true;

                const drawArm = (dir: number, width: number, color: string) => {
                     ctx.fillStyle = color;
                     if (dir === 0) ctx.fillRect(-width/2, -halfSize, width, halfSize); 
                     else if (dir === 1) ctx.fillRect(0, -width/2, halfSize, width); 
                     else if (dir === 2) ctx.fillRect(-width/2, 0, width, halfSize); 
                     else if (dir === 3) ctx.fillRect(-halfSize, -width/2, halfSize, width); 
                };

                ctx.fillStyle = '#334155'; 
                ctx.fillRect(-borderW/2, -borderW/2, borderW, borderW); 
                conns.forEach((c, i) => { if(c) drawArm(i, borderW, '#334155'); });

                ctx.fillStyle = '#0f172a'; 
                ctx.fillRect(-pipeWidth/2, -pipeWidth/2, pipeWidth, pipeWidth); 
                conns.forEach((c, i) => { if(c) drawArm(i, pipeWidth, '#0f172a'); });

                if (tile.liquidAmount > 0) {
                     const cap = 10;
                     const ratio = Math.min(1, tile.liquidAmount / cap);
                     const liqW = pipeWidth * 0.8 * ratio;
                     
                     // Color: Water vs Steam
                     const liquidColor = tile.liquidType === ResourceType.STEAM ? '#e2e8f0' : '#3b82f6';
                     
                     ctx.fillStyle = liquidColor;
                     ctx.fillRect(-liqW/2, -liqW/2, liqW, liqW); 
                     conns.forEach((c, i) => { if(c) drawArm(i, liqW, liquidColor); });

                     // Flow Animation
                     ctx.save();
                     ctx.beginPath();
                     const out = tile.rotation;
                     if (out === 0) ctx.rect(-liqW/2, -halfSize, liqW, halfSize);
                     else if (out === 1) ctx.rect(0, -liqW/2, halfSize, liqW);
                     else if (out === 2) ctx.rect(-liqW/2, 0, liqW, halfSize);
                     else if (out === 3) ctx.rect(-halfSize, -liqW/2, halfSize, liqW);
                     ctx.clip();
                     
                     ctx.fillStyle = tile.liquidType === ResourceType.STEAM ? '#fff' : '#93c5fd'; 
                     const speed = 0.04;
                     
                     for(let k=0; k<3; k++) {
                         const offset = (time * speed + k * (TILE_SIZE/2.5)) % TILE_SIZE;
                         let bx=0, by=0;
                         if (out === 0) by = -offset + halfSize; 
                         else if (out === 1) bx = offset - halfSize; 
                         else if (out === 2) by = offset - halfSize; 
                         else if (out === 3) bx = -offset + halfSize; 
                         
                         ctx.beginPath();
                         ctx.arc(bx, by, liqW * 0.35, 0, Math.PI*2);
                         ctx.fill();
                     }
                     ctx.restore();
                }
            }

            ctx.restore();
        }
    }

    // 3. Draw Power Laser Lines (Iterate Nodes)
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.4)'; // Yellow faint
    ctx.beginPath();
    
    // Optimization: Check only nearby nodes? For now, O(N^2) where N is number of power buildings is OK (<100 usually)
    for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
            const n1 = nodes[i];
            const n2 = nodes[j];
            
            const dist = Math.hypot(n1.x - n2.x, n1.y - n2.y);
            const range = (BUILDING_STATS[n1.type] as any)?.range || (BUILDING_STATS[n2.type] as any)?.range || 6;
            
            if (dist <= range) {
                // Adjust center for larger buildings
                const size1 = BUILDING_SIZES[n1.type] || 1;
                const size2 = BUILDING_SIZES[n2.type] || 1;
                
                const x1 = n1.x * TILE_SIZE + (size1 * TILE_SIZE)/2;
                const y1 = n1.y * TILE_SIZE + (size1 * TILE_SIZE)/2;
                const x2 = n2.x * TILE_SIZE + (size2 * TILE_SIZE)/2;
                const y2 = n2.y * TILE_SIZE + (size2 * TILE_SIZE)/2;
                
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
            }
        }
    }
    ctx.stroke();

    // 4. Draw Items
    const itemRadius = TILE_SIZE * 0.15;
    items.forEach(item => {
        const x = item.x + (item.targetX - item.x) * item.progress;
        const y = item.y + (item.targetY - item.y) * item.progress;
        
        if (x < visibleMinX || x > visibleMaxX || y < visibleMinY || y > visibleMaxY) return;

        const px = x * TILE_SIZE + TILE_SIZE / 2;
        const py = y * TILE_SIZE + TILE_SIZE / 2;

        if (item.resource === ResourceType.IRON) {
            ctx.fillStyle = '#cbd5e1'; 
        } else if (item.resource === ResourceType.COAL) {
            ctx.fillStyle = '#1e293b'; 
        } else {
            ctx.fillStyle = '#d97706'; 
        }
        
        ctx.beginPath();
        ctx.arc(px, py, itemRadius, 0, Math.PI * 2);
        ctx.fill();
    });

    // 5. Draw Particles
    particles.forEach(p => {
        if (p.x < visibleMinX || p.x > visibleMaxX || p.y < visibleMinY || p.y > visibleMaxY) return;

        const px = p.x * TILE_SIZE + TILE_SIZE / 2;
        const py = p.y * TILE_SIZE + TILE_SIZE / 2;
        
        ctx.globalAlpha = Math.min(1, p.life / 500);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
    });

    // 6. Multi-selection Ghosts
    if (selections.length > 0) {
        selections.forEach(sel => {
            const {x, y, rotation} = sel;
            // Large building size check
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
                const pulse = Math.sin(performance.now() / 200) * 0.2 + 0.5;
                const renderSize = TILE_SIZE * size;

                ctx.fillStyle = `rgba(255, 255, 255, ${pulse * 0.3})`;
                ctx.fillRect(px, py, renderSize, renderSize);
                ctx.strokeStyle = `rgba(255, 255, 255, ${pulse + 0.3})`;
                ctx.lineWidth = 1;
                ctx.strokeRect(px, py, renderSize, renderSize);
                
                if (selectedBuilding !== BuildingType.NONE) {
                    ctx.globalAlpha = 0.6; 
                    const cx = px + renderSize / 2;
                    const cy = py + renderSize / 2;
                    ctx.save();
                    ctx.translate(cx, cy);
                    
                    const s50 = TILE_SIZE * 0.5;
                    const s25 = TILE_SIZE * 0.25;
                    const s12 = TILE_SIZE * 0.125;

                    if (selectedBuilding === BuildingType.COAL_GENERATOR) {
                             ctx.fillStyle = '#fff';
                             ctx.fillRect(-renderSize/2 + 4, -renderSize/2 + 4, renderSize-8, renderSize-8);
                    } else if (selectedBuilding === BuildingType.CONVEYOR || 
                        selectedBuilding === BuildingType.DRILL || 
                        selectedBuilding === BuildingType.PUMP || 
                        selectedBuilding === BuildingType.CONDUIT) {
                        switch(rotation) {
                            case Direction.EAST: ctx.rotate(Math.PI / 2); break;
                            case Direction.SOUTH: ctx.rotate(Math.PI); break;
                            case Direction.WEST: ctx.rotate(-Math.PI / 2); break;
                        }
                        
                        if (selectedBuilding === BuildingType.CONDUIT) {
                            ctx.fillStyle = '#fff';
                            ctx.fillRect(-s25, -s25, s50, s50);
                        } else {
                            ctx.fillStyle = '#fff';
                            ctx.beginPath();
                            ctx.moveTo(0, -s25);
                            ctx.lineTo(s12, s12);
                            ctx.lineTo(-s12, s12);
                            ctx.fill();
                        }
                    } else if (selectedBuilding === BuildingType.GAS_TANK) {
                         ctx.fillStyle = '#fff';
                         ctx.roundRect(-s50/2, -TILE_SIZE*0.4, s50, TILE_SIZE*0.8, 2);
                         ctx.fill();
                    } else if (selectedBuilding === BuildingType.POWER_NODE) {
                         ctx.fillStyle = '#fff';
                         ctx.beginPath();
                         ctx.moveTo(0, -s25); ctx.lineTo(s12, s25); ctx.lineTo(-s12, s25);
                         ctx.fill();
                    } else {
                         ctx.fillStyle = '#fff';
                         ctx.fillRect(-s50/2, -s50/2, s50, s50);
                    }
                    ctx.restore();
                    ctx.globalAlpha = 1.0;
                }
            }
        });
    }

    ctx.restore(); 
};