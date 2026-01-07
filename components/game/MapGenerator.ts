import { BuildingType, GameMode, ResourceType, Tile, Direction } from '../../types';
import { GRID_H, GRID_W } from '../../config/constants';

export const generateMap = (gameMode: GameMode): Tile[][] => {
    // 1. Init Grid Data (Empty)
    const newGrid: Tile[][] = [];
    for (let y = 0; y < GRID_H; y++) {
      const row: Tile[] = [];
      for (let x = 0; x < GRID_W; x++) {
        const isCore = x === Math.floor(GRID_W / 2) && y === Math.floor(GRID_H / 2);
        row.push({
          x, y,
          type: isCore ? BuildingType.CORE : BuildingType.NONE,
          resourceDrop: undefined,
          rotation: Direction.NORTH,
          inventory: 0,
          liquidAmount: 0,
          lastMineTime: 0,
        });
      }
      newGrid.push(row);
    }

    const coreX = Math.floor(GRID_W / 2);
    const coreY = Math.floor(GRID_H / 2);

    // 2. Resource Generation Logic
    if (gameMode === GameMode.SANDBOX) {
        // --- SANDBOX GENERATION (4x4 SQUARES) ---
        const spawnPatch = (resource: ResourceType, count: number, minDist: number) => {
            const patchSize = 4;
            for (let i = 0; i < count; i++) {
                let valid = false;
                let attempts = 0;
                while (!valid && attempts < 100) {
                    const startX = Math.floor(Math.random() * (GRID_W - patchSize));
                    const startY = Math.floor(Math.random() * (GRID_H - patchSize));
                    const dist = Math.hypot(startX - coreX, startY - coreY);
                    
                    if (dist > minDist) {
                        let collision = false;
                        for(let py=0; py<patchSize; py++) {
                            for(let px=0; px<patchSize; px++) {
                                if (newGrid[startY+py][startX+px].resourceDrop) collision = true;
                            }
                        }
                        
                        if (!collision) {
                            valid = true;
                            for (let py = 0; py < patchSize; py++) {
                                for (let px = 0; px < patchSize; px++) {
                                    const tile = newGrid[startY + py][startX + px];
                                    if (tile.type === BuildingType.NONE) {
                                        tile.resourceDrop = resource;
                                    }
                                }
                            }
                        }
                    }
                    attempts++;
                }
            }
        };

        spawnPatch(ResourceType.COPPER, 60, 8);
        spawnPatch(ResourceType.IRON, 40, 15);
        spawnPatch(ResourceType.COAL, 40, 15);
        spawnPatch(ResourceType.WATER, 20, 10);

    } else {
        // --- NORMAL MODE (ORGANIC CLUSTERS) ---
        const spawnCluster = (resource: ResourceType, count: number, minDist: number, clusterSize: number) => {
             for (let i = 0; i < count; i++) {
                let cx = Math.floor(Math.random() * (GRID_W - 4)) + 2;
                let cy = Math.floor(Math.random() * (GRID_H - 4)) + 2;

                if (Math.hypot(cx - coreX, cy - coreY) < minDist) continue;

                let openList = [{x: cx, y: cy}];
                let size = 0;

                while (size < clusterSize && openList.length > 0) {
                    const idx = Math.floor(Math.random() * openList.length);
                    const {x, y} = openList.splice(idx, 1)[0];
                    
                    if (x >= 0 && x < GRID_W && y >= 0 && y < GRID_H) {
                        const tile = newGrid[y][x];
                        if (tile.type === BuildingType.NONE && !tile.resourceDrop) {
                            tile.resourceDrop = resource;
                            size++;
                            openList.push({x: x+1, y: y});
                            openList.push({x: x-1, y: y});
                            openList.push({x: x, y: y+1});
                            openList.push({x: x, y: y-1});
                        }
                    }
                }
            }
        };

        spawnCluster(ResourceType.COPPER, 80, 8, 9);
        spawnCluster(ResourceType.IRON, 50, 25, 8);
        spawnCluster(ResourceType.COAL, 40, 20, 8);
        spawnCluster(ResourceType.WATER, 30, 15, 12); 
    }

    return newGrid;
};