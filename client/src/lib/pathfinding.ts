// Pure pathfinding logic - FIXED VERSION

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
  PELLET: 6,
};

// Directions for movement (Up, Right, Down, Left)
export const DIRECTIONS = [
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
export const isValid = (x: number, y: number, grid: GridType) => {
  if (x < 0 || x >= grid[0].length || y < 0 || y >= grid.length) return false;
  return grid[y][x] !== CELL.WALL;
};

// --- DATA STRUCTURES ---

class Queue<T> {
  private elements: T[] = [];
  private headIndex = 0;

  get length() {
    return this.elements.length - this.headIndex;
  }

  enqueue(item: T) {
    this.elements.push(item);
  }

  dequeue(): T | undefined {
    if (this.headIndex < this.elements.length) {
      const item = this.elements[this.headIndex];
      this.headIndex++;
      return item;
    }
    return undefined;
  }
}

class PriorityQueue<T> {
  private elements: { item: T; priority: number; tieBreaker: number }[] = [];

  get length() {
    return this.elements.length;
  }

  enqueue(item: T, priority: number, tieBreaker: number = 0) {
    this.elements.push({ item, priority, tieBreaker });
    this.bubbleUp(this.elements.length - 1);
  }

  dequeue(): T | undefined {
    if (this.elements.length === 0) return undefined;
    const min = this.elements[0].item;
    const end = this.elements.pop()!;
    if (this.elements.length > 0) {
      this.elements[0] = end;
      this.sinkDown(0);
    }
    return min;
  }

  private bubbleUp(n: number) {
    const element = this.elements[n];
    while (n > 0) {
      const parentN = Math.floor((n - 1) / 2);
      const parent = this.elements[parentN];
      if (
        element.priority > parent.priority ||
        (element.priority === parent.priority && element.tieBreaker >= parent.tieBreaker)
      ) {
        break;
      }
      this.elements[parentN] = element;
      this.elements[n] = parent;
      n = parentN;
    }
  }

  private sinkDown(n: number) {
    const length = this.elements.length;
    const element = this.elements[n];
    while (true) {
      const leftN = 2 * n + 1;
      const rightN = 2 * n + 2;
      let swap = null;

      if (
        leftN < length &&
        (this.elements[leftN].priority < element.priority ||
          (this.elements[leftN].priority === element.priority &&
            this.elements[leftN].tieBreaker < element.tieBreaker))
      ) {
        swap = leftN;
      }

      if (rightN < length) {
        const compareTo = swap === null ? element : this.elements[leftN];
        if (
          this.elements[rightN].priority < compareTo.priority ||
          (this.elements[rightN].priority === compareTo.priority &&
            this.elements[rightN].tieBreaker < compareTo.tieBreaker)
        ) {
          swap = rightN;
        }
      }

      if (swap === null) break;
      this.elements[n] = this.elements[swap];
      this.elements[swap] = element;
      n = swap;
    }
  }
}

// --- ALGORITHMS ---

// BFS: Guaranteed shortest path. Explores layer by layer.
export function bfs(grid: GridType, start: Point, end: Point): PathResult {
  const visited: Point[] = [];
  const queue = new Queue<Point>();
  queue.enqueue(start);

  const cameFrom = new Map<string, Point | null>();
  const visitedSet = new Set<string>();

  const key = (p: Point) => `${p.x},${p.y}`;

  visitedSet.add(key(start));
  cameFrom.set(key(start), null); // start has no parent

  let success = false;

  while (queue.length > 0) {
    const current = queue.dequeue()!;
    visited.push(current);

    if (current.x === end.x && current.y === end.y) {
      success = true;
      break;
    }

    for (const dir of DIRECTIONS) {
      const next = { x: current.x + dir.x, y: current.y + dir.y };
      const k = key(next);

      if (isValid(next.x, next.y, grid) && !visitedSet.has(k)) {
        visitedSet.add(k); // Mark visited immediately to prevent duplicate enqueues for symmetric ripple
        cameFrom.set(k, current);
        queue.enqueue(next);
      }
    }
  }

  // Reconstruct path by tracing back from end → start
  const path: Point[] = [];
  if (success) {
    let current: Point | null | undefined = end;
    while (current != null) {
      path.unshift(current);
      current = cameFrom.get(key(current));
    }
  }

  return { path, visited, success };
}

// DFS: Not guaranteed shortest path, but explores deep first.
export function dfs(grid: GridType, start: Point, end: Point): PathResult {
  const visited: Point[] = [];
  const visitedSet = new Set<string>();
  const cameFrom = new Map<string, Point | null>();

  const key = (p: Point) => `${p.x},${p.y}`;

  // Stack stores nodes to visit along with their parent
  const stack: { current: Point; parent: Point | null }[] = [{ current: start, parent: null }];

  let success = false;

  while (stack.length > 0) {
    const { current, parent } = stack.pop()!;
    const k = key(current);

    // Skip already visited nodes
    if (visitedSet.has(k)) continue;

    visitedSet.add(k);
    visited.push(current);
    cameFrom.set(k, parent);

    if (current.x === end.x && current.y === end.y) {
      success = true;
      break;
    }

    const reverseDirs = [...DIRECTIONS].reverse();
    for (const dir of reverseDirs) {
      const next = { x: current.x + dir.x, y: current.y + dir.y };
      const nk = key(next);

      if (isValid(next.x, next.y, grid) && !visitedSet.has(nk)) {
        stack.push({ current: next, parent: current });
      }
    }
  }

  // Reconstruct path
  const path: Point[] = [];
  if (success) {
    let curr: Point | null | undefined = end;
    while (curr != null) {
      path.unshift(curr);
      curr = cameFrom.get(key(curr));
    }
  }

  return { path, visited, success };
}

// A*: Optimal pathfinding using heuristic (Manhattan distance).
// Explores fewest nodes by prioritizing nodes closer to goal.
export function aStar(grid: GridType, start: Point, end: Point): PathResult {
  const visited: Point[] = [];
  const openSet = new PriorityQueue<Point>();
  const cameFrom = new Map<string, Point | null>();
  const closedSet = new Set<string>();

  const gScore = new Map<string, number>();
  const key = (p: Point) => `${p.x},${p.y}`;
  // Heuristic: Euclidean distance (squared) aggressively prioritizes a straight line beam
  const heuristic = (a: Point, b: Point) => {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  };

  gScore.set(key(start), 0);
  const startH = heuristic(start, end);
  openSet.enqueue(start, startH, startH); // fScore = hScore, tieBreaker = hScore
  cameFrom.set(key(start), null);

  let success = false;

  while (openSet.length > 0) {
    const current = openSet.dequeue()!;
    const currentKey = key(current);

    // Skip if already processed (stale entry from re-enqueue)
    if (closedSet.has(currentKey)) continue;

    closedSet.add(currentKey);
    visited.push(current);

    if (current.x === end.x && current.y === end.y) {
      success = true;
      break;
    }

    for (const dir of DIRECTIONS) {
      const next = { x: current.x + dir.x, y: current.y + dir.y };
      const nextKey = key(next);

      if (!isValid(next.x, next.y, grid) || closedSet.has(nextKey)) continue;

      // g(next) = g(current) + 1 (uniform cost for grid movement)
      const tentativeG = (gScore.get(currentKey) ?? Infinity) + 1;

      if (tentativeG < (gScore.get(nextKey) ?? Infinity)) {
        // Found a better path to this neighbor
        cameFrom.set(nextKey, current);
        gScore.set(nextKey, tentativeG);
        const h = heuristic(next, end);
        const f = tentativeG + h;

        // Tiebreaker: prioritize nodes strictly closer to goal (h) to create a focused 'beam'
        openSet.enqueue(next, f, h);
      }
    }
  }

  // Reconstruct path
  const path: Point[] = [];
  if (success) {
    let current: Point | null | undefined = end;
    while (current != null) {
      path.unshift(current);
      current = cameFrom.get(key(current));
    }
  }

  return { path, visited, success };
}
