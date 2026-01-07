
import { BuildingType, Direction } from './types';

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
  [BuildingType.BATTERY]: 100,
  [BuildingType.GAS_TANK]: 80,
  [BuildingType.POWER_NODE]: 15,
  [BuildingType.STRUCTURE_BODY]: 0,
  [BuildingType.DELETE]: 0,
};

export const BUILDING_STATS = {
  [BuildingType.WALL]: {},
  [BuildingType.DRILL]: { mineSpeed: 1000 },
  [BuildingType.PUMP]: { mineSpeed: 200 }, // Faster tick for fluid extraction
  [BuildingType.CONVEYOR]: { speed: 0.05 },
  [BuildingType.CONDUIT]: { flowRate: 0.5, capacity: 10 },
  [BuildingType.COAL_GENERATOR]: { mineSpeed: 2000, capacity: 50 },
  [BuildingType.GAS_TANK]: { capacity: 100 },
  [BuildingType.POWER_NODE]: { range: 8 },
  [BuildingType.STRUCTURE_BODY]: {},
  [BuildingType.CORE]: {},
  [BuildingType.NONE]: {},
  [BuildingType.DELETE]: {},
};

export const DIRECTIONS = [
  { dx: 0, dy: -1 }, // NORTH
  { dx: 1, dy: 0 },  // EAST
  { dx: 0, dy: 1 },  // SOUTH
  { dx: -1, dy: 0 }, // WEST
];
