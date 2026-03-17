import express from "express";
import { getAllMazes, getMazeById, insertMaze, getAllRuns, insertRun } from "../server/db";
import { api } from "../shared/routes";
import { z } from "zod";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Maze API
app.get(api.mazes.list.path, async (_req, res) => {
  try {
    const mazes = getAllMazes();
    res.json(mazes);
  } catch (err) {
    res.status(500).json({ message: "Failed to load mazes" });
  }
});

app.get(api.mazes.get.path, async (req, res) => {
  const maze = getMazeById(Number(req.params.id));
  if (!maze) return res.status(404).json({ message: 'Maze not found' });
  res.json(maze);
});

app.post(api.mazes.create.path, async (req, res) => {
  try {
    const input = api.mazes.create.input.parse(req.body);
    const maze = insertMaze(input);
    res.status(201).json(maze);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ message: err.errors[0].message });
    }
    res.status(500).json({ message: "Internal server error" });
  }
});

// Runs API
app.get(api.runs.list.path, async (_req, res) => {
  const runs = getAllRuns();
  res.json(runs);
});

app.post(api.runs.create.path, async (req, res) => {
  try {
    const input = api.runs.create.input.parse(req.body);
    const run = insertRun({
      ...input,
      executionTimeMs: input.executionTimeMs ?? 0,
      success: input.success ?? true,
    });
    res.status(201).json(run);
  } catch (err) {
    res.status(500).json({ message: "Internal server error" });
  }
});

export default app;
