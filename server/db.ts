// FILE-BASED LOCAL STORAGE — replaces the fake DB stub
// Saves all mazes to `mazes.json` in the project root so they persist across restarts.

import * as fs from "fs";
import * as path from "path";

const DATA_FILE = fs.existsSync(path.resolve(process.cwd(), "mazes.json")) 
  ? path.resolve(process.cwd(), "mazes.json")
  : path.resolve(__dirname, "..", "mazes.json");

interface StoredData {
  mazes: any[];
  runs:  any[];
}

const CLASSIC_MAZES = [
  {
    id: 1,
    name: "Classic Box",
    gridData: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1],
      [1,0,2,0,0,0,0,0,0,0,1,0,0,0,0,0,0,3,0,1],
      [1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
    ],
    createdAt: new Date().toISOString()
  },
  {
    id: 2,
    name: "The Corridor",
    gridData: [
      [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
      [0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0],
      [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
      [0,0,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,0,0],
      [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
      [0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0],
      [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
    ],
    createdAt: new Date().toISOString()
  }
];

function loadData(): StoredData {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf-8");
      const parsed = JSON.parse(raw);
      if (parsed.mazes && parsed.mazes.length > 0) return parsed;
    }
  } catch { /* ignore parse errors */ }
  return { mazes: CLASSIC_MAZES, runs: [] };
}

function saveData(data: StoredData): void {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.warn("Failed to save data. This is expected on Vercel due to read-only filesystem.", err);
  }
}

function nextId(records: any[]): number {
  return records.length > 0 ? Math.max(...records.map(r => r.id)) + 1 : 1;
}

// ── Maze helpers ───────────────────────────────────────────────────────────────

export function getAllMazes(): any[] {
  return loadData().mazes.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function getMazeById(id: number): any | undefined {
  return loadData().mazes.find(m => m.id === id);
}

export function insertMaze(maze: { name: string; gridData: any }): any {
  const data = loadData();
  const record = { id: nextId(data.mazes), ...maze, createdAt: new Date().toISOString() };
  data.mazes.push(record);
  saveData(data);
  return record;
}

// ── Run helpers ────────────────────────────────────────────────────────────────

export function getAllRuns(): any[] {
  const data = loadData();
  return data.runs
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 50);
}

export function insertRun(run: {
  algorithm: string;
  stepsTaken: number;
  nodesVisited: number;
  executionTimeMs: number;
  success: boolean;
}): any {
  const data = loadData();
  const record = { id: nextId(data.runs), ...run, createdAt: new Date().toISOString() };
  data.runs.push(record);
  // Keep only the last 200 runs on disk to avoid unbounded growth
  if (data.runs.length > 200) data.runs = data.runs.slice(-200);
  saveData(data);
  return record;
}
