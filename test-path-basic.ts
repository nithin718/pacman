import { bfs, dfs, aStar, GridType } from './client/src/lib/pathfinding.js';

const grid: GridType = [
  [0, 0, 0, 0, 0],
  [0, 1, 1, 1, 0],
  [0, 1, 0, 1, 0],
  [0, 1, 1, 1, 0],
  [0, 0, 0, 0, 0],
];

const start = { x: 2, y: 2 }; // Inside the walls
const end = { x: 0, y: 0 };   // Outside

console.log("Testing Blocked Path:");
const resBfs = bfs(grid, start, end);
console.log("BFS Success:", resBfs.success, "Visited:", resBfs.visited.length);

console.log("Testing Simple Path:");
const start2 = { x: 1, y: 0 };
const end2 = { x: 3, y: 0 };

const resBfs2 = bfs(grid, start2, end2);
console.log("BFS Success:", resBfs2.success, "Path:", resBfs2.path);

const resDfs2 = dfs(grid, start2, end2);
console.log("DFS Success:", resDfs2.success, "Path:", resDfs2.path);

const resAstar2 = aStar(grid, start2, end2);
console.log("A* Success:", resAstar2.success, "Path:", resAstar2.path);

