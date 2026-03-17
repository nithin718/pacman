import { aStar, GridType } from './client/src/lib/pathfinding.js';

const grid: GridType = [];
for (let y = 0; y < 10; y++) {
  grid[y] = [];
  for (let x = 0; x < 20; x++) {
    grid[y][x] = 0; // all empty
  }
}

const start = { x: 2, y: 2 };
const end = { x: 18, y: 8 };

const res = aStar(grid, start, end);
console.log("Path:", res.path);
console.log("Nodes Visited:", res.visited.length);
