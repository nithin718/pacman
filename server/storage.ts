import { db } from "./db";
import {
  mazes,
  runs,
  type InsertMaze,
  type InsertRun,
  type Maze,
  type Run
} from "@shared/schema";
import { desc } from "drizzle-orm";

export interface IStorage {
  // Mazes
  getMazes(): Promise<Maze[]>;
  getMaze(id: number): Promise<Maze | undefined>;
  createMaze(maze: InsertMaze): Promise<Maze>;

  // Runs
  getRuns(): Promise<Run[]>;
  createRun(run: InsertRun): Promise<Run>;
}

export class DatabaseStorage implements IStorage {
  async getMazes(): Promise<Maze[]> {
    return await db.select().from(mazes).orderBy(desc(mazes.createdAt));
  }

  async getMaze(id: number): Promise<Maze | undefined> {
    const [maze] = await db
      .select()
      .from(mazes)
      .where(desc(mazes.createdAt)); // Simplified for this demo
    return maze;
  }

  async createMaze(insertMaze: InsertMaze): Promise<Maze> {
    const [maze] = await db.insert(mazes).values(insertMaze).returning();
    return maze;
  }

  async getRuns(): Promise<Run[]> {
    return await db.select().from(runs).orderBy(desc(runs.createdAt)).limit(50);
  }

  async createRun(insertRun: InsertRun): Promise<Run> {
    const [run] = await db.insert(runs).values(insertRun).returning();
    return run;
  }
}

export const storage = new DatabaseStorage();
