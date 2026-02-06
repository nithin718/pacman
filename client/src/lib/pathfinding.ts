// Pure pathfinding logic

export type Point = { x: number; y: number };
export type GridType = number[][];

// Grid Cell Types
export const CELL = {
  EMPTY: 0,
  WALL: 1,
  START: 2,
  END: 3,
  VISITED: 4,
  PATH: 5,
};

// Directions for movement (Up, Right, Down, Left)
const DIRECTIONS = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

export interface PathResult {
  path: Point[];
  visited: Point[];
  success: boolean;
}

// Helper to check bounds
const isValid = (x: number, y: number, grid: GridType) => {
  return x >= 0 && x < grid[0].length && y >= 0 && y < grid.length && grid[y][x] !== CELL.WALL;
};

// --- ALGORITHMS ---

export function bfs(grid: GridType, start: Point, end: Point): PathResult {
  const visited: Point[] = [];
  const queue: Point[] = [start];
  const cameFrom = new Map<string, Point | null>();
  const visitedSet = new Set<string>();

  const key = (p: Point) => `${p.x},${p.y}`;

  visitedSet.add(key(start));
  cameFrom.set(key(start), null);

  let success = false;

  while (queue.length > 0) {
    const current = queue.shift()!;
    visited.push(current);

    if (current.x === end.x && current.y === end.y) {
      success = true;
      break;
    }

    for (const dir of DIRECTIONS) {
      const next = { x: current.x + dir.x, y: current.y + dir.y };
      const k = key(next);

      if (isValid(next.x, next.y, grid) && !visitedSet.has(k)) {
        queue.push(next);
        visitedSet.add(k);
        cameFrom.set(k, current);
      }
    }
  }

  // Reconstruct path
  const path: Point[] = [];
  if (success) {
    let current: Point | null | undefined = end;
    while (current) {
      path.unshift(current);
      current = cameFrom.get(key(current));
    }
  }

  return { path, visited, success };
}

export function dfs(grid: GridType, start: Point, end: Point): PathResult {
  const visited: Point[] = [];
  const stack: Point[] = [start];
  const cameFrom = new Map<string, Point | null>();
  const visitedSet = new Set<string>();

  const key = (p: Point) => `${p.x},${p.y}`;
  
  // DFS typically doesn't need a visited set for pushing to stack if we just check immediate parent, 
  // but to avoid cycles and redundant processing in a grid, we track visited.
  // NOTE: This implementation is "randomized" by shuffling neighbors as requested? 
  // For standard DFS, we just take neighbors. We can shuffle directions for randomness.

  let success = false;

  while (stack.length > 0) {
    const current = stack.pop()!;
    
    // If already processed (popped before), skip
    if (visitedSet.has(key(current))) continue;

    visited.push(current);
    visitedSet.add(key(current));

    if (current.x === end.x && current.y === end.y) {
      success = true;
      break;
    }

    // Randomized neighbor selection for "Pac-Man" feel
    const shuffledDirs = [...DIRECTIONS].sort(() => Math.random() - 0.5);

    for (const dir of shuffledDirs) {
      const next = { x: current.x + dir.x, y: current.y + dir.y };
      const k = key(next);

      if (isValid(next.x, next.y, grid) && !visitedSet.has(k)) {
        stack.push(next);
        // We only set parent if not visited to trace one possible path
        if (!cameFrom.has(k)) {
           cameFrom.set(k, current);
        }
      }
    }
  }

  const path: Point[] = [];
  if (success) {
    let current: Point | null | undefined = end;
    while (current && !(current.x === start.x && current.y === start.y)) {
      path.unshift(current);
      current = cameFrom.get(key(current));
    }
    path.unshift(start);
  }

  return { path, visited, success };
}

export function aStar(grid: GridType, start: Point, end: Point): PathResult {
  // Simple Priority Queue would be better, but array sort is fine for small 20x10 grid
  const visited: Point[] = [];
  const openSet: Point[] = [start];
  const cameFrom = new Map<string, Point | null>();
  
  const gScore = new Map<string, number>();
  const fScore = new Map<string, number>();

  const key = (p: Point) => `${p.x},${p.y}`;
  const heuristic = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

  gScore.set(key(start), 0);
  fScore.set(key(start), heuristic(start, end));

  let success = false;

  while (openSet.length > 0) {
    // Get node with lowest fScore
    openSet.sort((a, b) => (fScore.get(key(a)) ?? Infinity) - (fScore.get(key(b)) ?? Infinity));
    const current = openSet.shift()!;
    visited.push(current);

    if (current.x === end.x && current.y === end.y) {
      success = true;
      break;
    }

    for (const dir of DIRECTIONS) {
      const next = { x: current.x + dir.x, y: current.y + dir.y };
      const nextKey = key(next);

      if (!isValid(next.x, next.y, grid)) continue;

      const tentativeG = (gScore.get(key(current)) ?? Infinity) + 1;

      if (tentativeG < (gScore.get(nextKey) ?? Infinity)) {
        cameFrom.set(nextKey, current);
        gScore.set(nextKey, tentativeG);
        fScore.set(nextKey, tentativeG + heuristic(next, end));

        if (!openSet.some(p => p.x === next.x && p.y === next.y)) {
          openSet.push(next);
        }
      }
    }
  }

  const path: Point[] = [];
  if (success) {
    let current: Point | null | undefined = end;
    while (current) {
      path.unshift(current);
      current = cameFrom.get(key(current));
    }
  }

  return { path, visited, success };
}
