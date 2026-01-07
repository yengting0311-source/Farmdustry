
import { BuildingType, Direction } from '../types';

export const TILE_SIZE = 24; 
export const GRID_W = 128; 
export const GRID_H = 128; 
export const GAME_TICK_MS = 1000 / 60; // 60 FPS

export const COSTS: Record<BuildingType, number> = {
  [BuildingType.NONE]: 0,
  [BuildingType.CORE]: 0,
  [BuildingType.WALL]: 10,
  [BuildingType.DRILL]: 25,
  [BuildingType.PUMP]: 35,
  [BuildingType.CONVEYOR]: 5,
  [BuildingType.CONDUIT]: 8,
  [BuildingType.COAL_GENERATOR]: 150,
  [BuildingType.BATTERY]: 100, // New
  [BuildingType.GAS_TANK]: 80,
  [BuildingType.POWER_NODE]: 15,
  [BuildingType.STRUCTURE_BODY]: 0,
  [BuildingType.DELETE]: 0,
};

// Size in tiles (width/height)
export const BUILDING_SIZES: Record<BuildingType, number> = {
    [BuildingType.COAL_GENERATOR]: 4,
    [BuildingType.CORE]: 3,
    [BuildingType.NONE]: 1,
    [BuildingType.WALL]: 1,
    [BuildingType.DRILL]: 1,
    [BuildingType.PUMP]: 1,
    [BuildingType.CONVEYOR]: 1,
    [BuildingType.CONDUIT]: 1,
    [BuildingType.BATTERY]: 1, // New
    [BuildingType.GAS_TANK]: 1,
    [BuildingType.POWER_NODE]: 1,
    [BuildingType.STRUCTURE_BODY]: 1,
    [BuildingType.DELETE]: 1,
};

export const BUILDING_STATS = {
  [BuildingType.WALL]: {},
  [BuildingType.DRILL]: { mineSpeed: 1000, capacity: 10 },
  [BuildingType.PUMP]: { mineSpeed: 200 }, 
  [BuildingType.CONVEYOR]: { speed: 0.05 },
  [BuildingType.CONDUIT]: { flowRate: 0.5, capacity: 10 },
  [BuildingType.COAL_GENERATOR]: { mineSpeed: 2000, capacity: 50 },
  [BuildingType.BATTERY]: { capacity: 2000 }, // Stores 2000 power
  [BuildingType.GAS_TANK]: { capacity: 100 },
  [BuildingType.POWER_NODE]: { range: 8 },
  [BuildingType.CORE]: { capacity: 500 }, // Core holds a bit of power
  [BuildingType.NONE]: {},
  [BuildingType.DELETE]: {},
  [BuildingType.STRUCTURE_BODY]: {},
};

export const DIRECTIONS = [
  { dx: 0, dy: -1 }, // NORTH
  { dx: 1, dy: 0 },  // EAST
  { dx: 0, dy: 1 },  // SOUTH
  { dx: -1, dy: 0 }, // WEST
];
