import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===

// Store custom grid configurations
export const mazes = pgTable("mazes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  // JSON array of arrays or flat string representing the 20x10 grid
  // 0: Empty, 1: Wall, 2: Start, 3: End
  gridData: jsonb("grid_data").notNull(), 
  createdAt: timestamp("created_at").defaultNow(),
});

// Store history of pathfinding runs
export const runs = pgTable("runs", {
  id: serial("id").primaryKey(),
  algorithm: text("algorithm").notNull(), // 'BFS', 'DFS', 'A*'
  stepsTaken: integer("steps_taken").notNull(),
  nodesVisited: integer("nodes_visited").notNull(),
  executionTimeMs: integer("execution_time_ms"),
  success: boolean("success").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// === SCHEMAS ===
export const insertMazeSchema = createInsertSchema(mazes).omit({ id: true, createdAt: true });
export const insertRunSchema = createInsertSchema(runs).omit({ id: true, createdAt: true });

// === EXPLICIT API TYPES ===
export type Maze = typeof mazes.$inferSelect;
export type InsertMaze = z.infer<typeof insertMazeSchema>;

export type Run = typeof runs.$inferSelect;
export type InsertRun = z.infer<typeof insertRunSchema>;

export type MazeResponse = Maze;
export type RunResponse = Run;
