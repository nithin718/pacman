import { bfs, dfs, aStar } from './client/src/lib/pathfinding.js';

const grid = [
  [1, 1, 1, 1, 1],
  [1, 0, 1, 0, 1],
  [1, 0, 1, 0, 1],
  [1, 0, 1, 0, 1],
  [1, 1, 1, 1, 1],
];

const start = { x: 1, y: 1 };
const end = { x: 3, y: 3 };

console.log("Testing BFS (Blocked):");
console.log(bfs(grid, start, end));

console.log("\nTesting DFS (Blocked):");
console.log(dfs(grid, start, end));

console.log("\nTesting A* (Blocked):");
console.log(aStar(grid, start, end));
