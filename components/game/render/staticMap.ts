import { ResourceType, Tile } from '../../../types';
import { GRID_H, GRID_W, TILE_SIZE } from '../../../config/constants';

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