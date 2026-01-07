
export enum BuildingType {
  NONE = 'NONE',
  WALL = 'WALL',
  DRILL = 'DRILL',
  PUMP = 'PUMP',      // New
  CONVEYOR = 'CONVEYOR',
  CONDUIT = 'CONDUIT', // New
  COAL_GENERATOR = 'COAL_GENERATOR', // New
  BATTERY = 'BATTERY',               // New
  GAS_TANK = 'GAS_TANK',             // New
  POWER_NODE = 'POWER_NODE',         // New
  STRUCTURE_BODY = 'STRUCTURE_BODY', // New: Occupies space for larger buildings
  CORE = 'CORE',
  DELETE = 'DELETE', 
}

export enum ResourceType {
  COPPER = 'COPPER',
  IRON = 'IRON',
  COAL = 'COAL',
  WATER = 'WATER',
  STEAM = 'STEAM', // New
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
  inventory: number; // For solid items buffering (if needed in future)
  liquidAmount: number; // Separate inventory for liquids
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
  x: number; // Grid coordinates (float)
  y: number;
  targetX: number;
  targetY: number;
  progress: number; // 0 to 1 movement between tiles
  resource: ResourceType;
}

export interface GameState {
  money: number;
  score: number;
  power: number; // New
  maxPower: number; // New
  startTime: number;
}