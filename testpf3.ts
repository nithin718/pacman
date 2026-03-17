import { bfs, dfs, aStar, GridType } from './client/src/lib/pathfinding.js';

// 10x10 grid
const grid: GridType = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 1, 1, 1, 1, 0, 0, 0, 0],
  [0, 1, 0, 0, 0, 1, 0, 0, 0, 0],
  [0, 1, 0, 1, 0, 1, 0, 0, 0, 0],
  [0, 1, 0, 1, 0, 1, 0, 0, 0, 0],
  [0, 1, 0, 1, 1, 1, 0, 0, 0, 0],
  [0, 1, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
];

const start = { x: 2, y: 3 }; 
const end = { x: 8, y: 8 };   

console.log("Testing Maze Path:");
const resBfs = bfs(grid, start, end);
console.log("BFS Success:", resBfs.success, "Path:", resBfs.path, "Visited:", resBfs.visited.length);

const resDfs = dfs(grid, start, end);
console.log("DFS Success:", resDfs.success, "Path:", resDfs.path, "Visited:", resDfs.visited.length);

const resAstar = aStar(grid, start, end);
console.log("A* Success:", resAstar.success, "Path:", resAstar.path, "Visited:", resAstar.visited.length);
