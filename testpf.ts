import { bfs, dfs, aStar } from './client/src/lib/pathfinding.js';

const grid = [
    [1, 1, 1, 1, 1],
    [1, 0, 0, 0, 1],
    [1, 0, 1, 0, 1],
    [1, 0, 0, 0, 1],
    [1, 1, 1, 1, 1],
];

const start = { x: 1, y: 1 };
const end = { x: 3, y: 3 };

console.log("Testing BFS:");
const bfsRes = bfs(grid, start, end);
console.log(`Success: ${bfsRes.success}, Path: ${bfsRes.path.length}, Visited: ${bfsRes.visited.length}`);
console.log(bfsRes);

console.log("\nTesting DFS:");
const dfsRes = dfs(grid, start, end);
console.log(`Success: ${dfsRes.success}, Path: ${dfsRes.path.length}, Visited: ${dfsRes.visited.length}`);

console.log("\nTesting A*:");
const aStarRes = aStar(grid, start, end);
console.log(`Success: ${aStarRes.success}, Path: ${aStarRes.path.length}, Visited: ${aStarRes.visited.length}`);
