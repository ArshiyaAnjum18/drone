import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";

// Types for our RL Environment
interface Point {
  x: number;
  y: number;
}

interface Environment {
  gridSize: number;
  start: Point;
  target: Point;
  obstacles: Point[];
}

let currentEnv: Environment = {
  gridSize: 10,
  start: { x: 0, y: 0 },
  target: { x: 9, y: 9 },
  obstacles: [
    { x: 2, y: 2 }, { x: 2, y: 3 }, { x: 2, y: 4 },
    { x: 5, y: 5 }, { x: 6, y: 5 }, { x: 7, y: 5 },
    { x: 4, y: 8 }, { x: 5, y: 8 }, { x: 6, y: 8 },
  ],
};

// Mock Training Metrics
const generateMetrics = () => {
  const metrics = [];
  for (let i = 0; i < 100; i++) {
    metrics.push({
      episode: i,
      reward: -200 + Math.pow(i, 1.2) + Math.random() * 50,
      successRate: Math.min(100, (i / 100) * 100 + (Math.random() * 10)),
      steps: Math.max(10, 100 - i + Math.random() * 20),
    });
  }
  return metrics;
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Endpoints
  app.get("/api/environment", (req, res) => {
    res.json(currentEnv);
  });

  app.post("/api/environment", (req, res) => {
    currentEnv = req.body;
    res.json({ status: "success", environment: currentEnv });
  });

  app.get("/api/metrics", (req, res) => {
    res.json(generateMetrics());
  });

  app.post("/api/train", (req, res) => {
    // Simulate training start
    res.json({ status: "training_started", message: "Reinforcement Learning model training initiated." });
  });

  app.post("/api/simulate", (req, res) => {
    // Generate a mock optimal path based on current environment
    // This is a simple A* or BFS mock for visualization
    const path: Point[] = [];
    let curr = { ...currentEnv.start };
    path.push({ ...curr });

    // Simple greedy movement towards target for demo purposes
    const maxSteps = 50;
    let steps = 0;
    while ((curr.x !== currentEnv.target.x || curr.y !== currentEnv.target.y) && steps < maxSteps) {
      if (curr.x < currentEnv.target.x) curr.x++;
      else if (curr.x > currentEnv.target.x) curr.x--;
      else if (curr.y < currentEnv.target.y) curr.y++;
      else if (curr.y > currentEnv.target.y) curr.y--;
      
      path.push({ ...curr });
      steps++;
    }

    res.json({ 
      path, 
      status: "simulation_complete",
      totalSteps: path.length,
      totalReward: 100 - path.length 
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
    app.get("*", (req, res) => {
      res.sendFile(path.resolve("dist/index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
