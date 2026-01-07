
export enum BuildingType {
  NONE = 'NONE',
  WALL = 'WALL',
  DRILL = 'DRILL',
  PUMP = 'PUMP',
  CONVEYOR = 'CONVEYOR',
  CONDUIT = 'CONDUIT',
  COAL_GENERATOR = 'COAL_GENERATOR', 
  BATTERY = 'BATTERY', // New
  GAS_TANK = 'GAS_TANK',
  POWER_NODE = 'POWER_NODE',
  STRUCTURE_BODY = 'STRUCTURE_BODY',
  CORE = 'CORE',
  DELETE = 'DELETE', 
}

export enum ResourceType {
  COPPER = 'COPPER',
  IRON = 'IRON',
  COAL = 'COAL',
  WATER = 'WATER',
  STEAM = 'STEAM',
}

export enum Direction {
  NORTH = 0,
  EAST = 1,
  SOUTH = 2,
  WEST = 3,
}

export enum GameMode {
  NORMAL = 'NORMAL',
  SANDBOX = 'SANDBOX',
}

export interface Tile {
  x: number;
  y: number;
  type: BuildingType;
  resourceDrop?: ResourceType; 
  rotation: Direction;
  inventory: number;
  liquidAmount: number;
  liquidType?: ResourceType;
  lastMineTime?: number;
  lastMoveTime?: number;
  masterX?: number; 
  masterY?: number;
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

export interface Item {
  id: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  progress: number;
  resource: ResourceType;
}

export interface GameState {
  money: number;
  score: number;
  power: number;
  maxPower: number; // New
  startTime: number;
}
