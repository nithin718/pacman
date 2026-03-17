import express from "express";
import { registerRoutes } from "../server/routes";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Initialize routes synchronously or block until ready.
// Vercel serverless functions handle async setups, but `registerRoutes`
// returns a promise. We need to await it before exporting, or top-level await.

// Top level await is available in ES modules.
await registerRoutes({} as any, app); // pass fake httpServer

export default app;
