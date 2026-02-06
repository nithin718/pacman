import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { mazes } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // === Mazes ===
  app.get(api.mazes.list.path, async (_req, res) => {
    const mazes = await storage.getMazes();
    res.json(mazes);
  });

  app.post(api.mazes.create.path, async (req, res) => {
    try {
      const input = api.mazes.create.input.parse(req.body);
      const maze = await storage.createMaze(input);
      res.status(201).json(maze);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.get(api.mazes.get.path, async (req, res) => {
    const maze = await storage.getMaze(Number(req.params.id));
    if (!maze) {
      return res.status(404).json({ message: 'Maze not found' });
    }
    res.json(maze);
  });

  // === Runs ===
  app.get(api.runs.list.path, async (_req, res) => {
    const runs = await storage.getRuns();
    res.json(runs);
  });

  app.post(api.runs.create.path, async (req, res) => {
    try {
      const input = api.runs.create.input.parse(req.body);
      const run = await storage.createRun(input);
      res.status(201).json(run);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  // === Seed Initial Data ===
  const existingMazes = await storage.getMazes();
  if (existingMazes.length === 0) {
    console.log("Seeding initial mazes...");
    
    // Create a default 20x10 empty grid
    const createEmptyGrid = () => Array(10).fill(null).map(() => Array(20).fill(0));
    
    const defaultGrid = createEmptyGrid();
    // Add some walls
    for(let i=0; i<20; i++) {
        defaultGrid[0][i] = 1; // Top wall
        defaultGrid[9][i] = 1; // Bottom wall
    }
    for(let i=0; i<10; i++) {
        defaultGrid[i][0] = 1; // Left wall
        defaultGrid[i][19] = 1; // Right wall
    }
    // Start and End
    defaultGrid[5][2] = 2; // Start
    defaultGrid[5][17] = 3; // End
    
    // Obstacles
    defaultGrid[3][10] = 1;
    defaultGrid[4][10] = 1;
    defaultGrid[5][10] = 1;
    defaultGrid[6][10] = 1;

    await storage.createMaze({
      name: "Classic Box",
      gridData: defaultGrid
    });

    const maze2 = createEmptyGrid();
    maze2[5][2] = 2;
    maze2[5][17] = 3;
    // Spiral-ish
    for(let i=2; i<18; i++) maze2[2][i] = 1;
    for(let i=2; i<18; i++) maze2[7][i] = 1;

    await storage.createMaze({
      name: "The Corridor",
      gridData: maze2
    });
  }

  return httpServer;
}
