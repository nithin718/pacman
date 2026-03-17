import { getAllMazes, getMazeById, insertMaze, getAllRuns, insertRun } from "./db";
import type { InsertMaze, InsertRun, Maze, Run } from "@shared/schema";

export interface IStorage {
  getMazes(): Promise<Maze[]>;
  getMaze(id: number): Promise<Maze | undefined>;
  createMaze(maze: InsertMaze): Promise<Maze>;
  getRuns(): Promise<Run[]>;
  createRun(run: InsertRun): Promise<Run>;
}

export class DatabaseStorage implements IStorage {
  async getMazes(): Promise<Maze[]> {
    return getAllMazes() as Maze[];
  }

  async getMaze(id: number): Promise<Maze | undefined> {
    return getMazeById(id) as Maze | undefined;
  }

  async createMaze(maze: InsertMaze): Promise<Maze> {
    return insertMaze(maze) as Maze;
  }

  async getRuns(): Promise<Run[]> {
    return getAllRuns() as Run[];
  }

  async createRun(run: InsertRun): Promise<Run> {
    return insertRun(run) as Run;
  }
}

export const storage = new DatabaseStorage();
