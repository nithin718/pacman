import { useState, useEffect, useCallback, useRef } from "react";
import { Grid } from "@/components/Grid";
import { cn } from "@/lib/utils";
import { ArcadeCard } from "@/components/ArcadeCard";
import { StatsDisplay } from "@/components/StatsDisplay";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { useMazes, useCreateMaze, useCreateRun } from "@/hooks/use-mazes";
import { bfs, dfs, aStar, CELL, GridType, Point, PathResult, DIRECTIONS, isValid } from "@/lib/pathfinding";
import { Play, RotateCcw, Save, Shuffle, Zap, Ghost, Eye, ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const ROWS = 15;
const COLS = 28;
const DEFAULT_SPEED = 200;
const ANIMATION_SPEED = 30;

type Direction = { x: number; y: number };
type Entity = { x: number; y: number; dir: Direction; nextDir?: Direction; color?: string };
type GameStateType = 'READY' | 'PLAYING' | 'GAME_OVER' | 'PATH_PAUSED';

export default function Visualizer() {
  const [grid, setGrid] = useState<GridType>([]);
  const [pacman, setPacman] = useState<Entity>({ x: 1, y: 1, dir: { x: 1, y: 0 }, nextDir: { x: 1, y: 0 } });
  const [ghosts, setGhosts] = useState<Entity[]>([{ x: COLS - 2, y: ROWS - 2, dir: { x: -1, y: 0 }, color: '#ef4444' }]);
  const [score, setScore] = useState(0);
  const [gameState, setGameState] = useState<GameStateType>('READY');
  const [autoObstacles, setAutoObstacles] = useState(false);

  const [algorithm, setAlgorithm] = useState("BFS");
  const [path, setPath] = useState<Point[]>([]);
  const [visited, setVisited] = useState<Point[]>([]);
  const [runStats, setRunStats] = useState({ stepsTaken: 0, nodesVisited: 0, executionTimeMs: "0", algorithm: "", success: true });
  const [runHistory, setRunHistory] = useState<any[]>([]);

  const [mazeName, setMazeName] = useState("");
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [animationSpeed, setAnimationSpeed] = useState(ANIMATION_SPEED);
  const [hazardSpeed, setHazardSpeed] = useState(2000);

  // Frozen snapshot of positions at the moment VISUALIZE is clicked (prevents ghost movement between runs)
  const [frozenPacman, setFrozenPacman] = useState<Entity | null>(null);
  const [frozenGhosts, setFrozenGhosts] = useState<Entity[] | null>(null);
  const [frozenGrid, setFrozenGrid] = useState<GridType | null>(null);

  const { data: savedMazes } = useMazes();
  const createMaze = useCreateMaze();
  const createRun = useCreateRun();

  const pacmanRef = useRef(pacman);
  const ghostsRef = useRef(ghosts);
  const gridRef = useRef(grid);
  const gameStateRef = useRef(gameState);
  const scoreRef = useRef(score);

  const pathIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const visitedQueueRef = useRef<Point[]>([]);
  const pathQueueRef = useRef<Point[]>([]);

  useEffect(() => { pacmanRef.current = pacman; }, [pacman]);
  useEffect(() => { ghostsRef.current = ghosts; }, [ghosts]);
  useEffect(() => { gridRef.current = grid; }, [grid]);
  useEffect(() => { gameStateRef.current = gameState; }, [gameState]);
  useEffect(() => { scoreRef.current = score; }, [score]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameStateRef.current !== 'PLAYING') return;
      let newDir: Direction | null = null;
      switch (e.key) {
        case 'ArrowUp': newDir = { x: 0, y: -1 }; break;
        case 'ArrowDown': newDir = { x: 0, y: 1 }; break;
        case 'ArrowLeft': newDir = { x: -1, y: 0 }; break;
        case 'ArrowRight': newDir = { x: 1, y: 0 }; break;
      }
      if (newDir) {
        e.preventDefault();
        setPacman(prev => ({ ...prev, nextDir: newDir as Direction }));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const resetGame = useCallback((keepWalls = false) => {
    if (pathIntervalRef.current) {
      clearInterval(pathIntervalRef.current);
      pathIntervalRef.current = null;
    }
    setGrid(prevGrid => {
      const newGrid: GridType = [];
      for (let y = 0; y < ROWS; y++) {
        const row = [];
        for (let x = 0; x < COLS; x++) {
          if (keepWalls && prevGrid[y]?.[x] === CELL.WALL) {
            row.push(CELL.WALL);
          } else {
            row.push(CELL.PELLET);
          }
        }
        newGrid.push(row);
      }
      newGrid[1][1] = CELL.EMPTY;
      newGrid[ROWS - 2][COLS - 2] = CELL.EMPTY;
      return newGrid;
    });
    setPacman({ x: 1, y: 1, dir: { x: 1, y: 0 }, nextDir: { x: 1, y: 0 } });
    setGhosts([{ x: COLS - 2, y: ROWS - 2, dir: { x: -1, y: 0 }, color: '#ef4444' }]);
    setScore(0);
    setGameState('READY');
    setPath([]);
    setVisited([]);
    setRunStats({ stepsTaken: 0, nodesVisited: 0, executionTimeMs: "0", algorithm: "", success: true });
    setRunHistory([]);
    setFrozenPacman(null);
    setFrozenGhosts(null);
    setFrozenGrid(null);
    visitedQueueRef.current = [];
    pathQueueRef.current = [];
  }, []);

  useEffect(() => {
    if (grid.length === 0) resetGame();
  }, [resetGame, grid.length]);

  const handleCellClick = (x: number, y: number) => {
    // Allow wall placement in READY and PATH_PAUSED modes
    if (gameState === 'PLAYING' || gameState === 'GAME_OVER') return;
    const activePacman = frozenPacman ?? pacman;
    const activeGhosts = frozenGhosts ?? ghosts;
    if (activePacman.x === x && activePacman.y === y) return;
    if (activeGhosts.some(g => g.x === x && g.y === y)) return;

    // When in PATH_PAUSED, edit the frozen grid
    if (gameState === 'PATH_PAUSED' && frozenGrid) {
      const newGrid = frozenGrid.map(row => [...row]);
      newGrid[y][x] = newGrid[y][x] === CELL.WALL ? CELL.PELLET : CELL.WALL;
      setFrozenGrid(newGrid);
      setGrid(newGrid);
    } else {
      const newGrid = grid.map(row => [...row]);
      newGrid[y][x] = newGrid[y][x] === CELL.WALL ? CELL.PELLET : CELL.WALL;
      setGrid(newGrid);
    }
  };

  // Game loop
  useEffect(() => {
    const tick = () => {
      if (gameStateRef.current !== 'PLAYING') return;

      const currentGrid = gridRef.current.map(row => [...row]);
      const p = { ...pacmanRef.current };
      const gs = ghostsRef.current.map(g => ({ ...g }));

      const tryNextX = p.x + p.nextDir!.x;
      const tryNextY = p.y + p.nextDir!.y;
      if (isValid(tryNextX, tryNextY, currentGrid)) p.dir = p.nextDir!;

      const nextX = p.x + p.dir.x;
      const nextY = p.y + p.dir.y;
      if (isValid(nextX, nextY, currentGrid)) {
        p.x = nextX;
        p.y = nextY;
      }

      let newScore = scoreRef.current;
      if (currentGrid[p.y][p.x] === CELL.PELLET) {
        currentGrid[p.y][p.x] = CELL.EMPTY;
        newScore += 10;
        setScore(newScore);
        scoreRef.current = newScore;
        setGrid(currentGrid);
      }
      setPacman(p);

      const updatedGhosts = gs.map(ghost => {
        let possibleDirs = DIRECTIONS.filter(d =>
          isValid(ghost.x + d.x, ghost.y + d.y, currentGrid)
        );
        const forwardDirs = possibleDirs.filter(
          d => !(d.x === -ghost.dir.x && d.y === -ghost.dir.y)
        );
        if (forwardDirs.length > 0) possibleDirs = forwardDirs;
        if (possibleDirs.length === 0) return ghost;

        let chosenDir = possibleDirs[0];
        if (Math.random() < 0.8) {
          let minDist = Infinity;
          for (const d of possibleDirs) {
            const dist = Math.abs(ghost.x + d.x - p.x) + Math.abs(ghost.y + d.y - p.y);
            if (dist < minDist) { minDist = dist; chosenDir = d; }
          }
        } else {
          chosenDir = possibleDirs[Math.floor(Math.random() * possibleDirs.length)];
        }
        return { ...ghost, dir: chosenDir, x: ghost.x + chosenDir.x, y: ghost.y + chosenDir.y };
      });
      setGhosts(updatedGhosts);

      const collision = updatedGhosts.some(g => g.x === p.x && g.y === p.y);
      if (collision) setGameState('GAME_OVER');
    };

    const interval = setInterval(tick, DEFAULT_SPEED);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!autoObstacles || gameState !== 'PLAYING') return;
    const timer = setInterval(() => {
      const x = Math.floor(Math.random() * COLS);
      const y = Math.floor(Math.random() * ROWS);
      const g = gridRef.current;
      if (!g[y] || g[y][x] === CELL.WALL) return;
      const p = pacmanRef.current;
      const gs = ghostsRef.current;
      if ((p.x === x && p.y === y) || gs.some(g => g.x === x && g.y === y)) return;
      const newGrid = g.map(row => [...row]);
      newGrid[y][x] = CELL.WALL;
      setGrid(newGrid);
    }, hazardSpeed);
    return () => clearInterval(timer);
  }, [autoObstacles, gameState, hazardSpeed]);

  // =============================================
  // KEY FIX: visualizePath can run from PLAYING or PATH_PAUSED
  // It uses a frozen snapshot so the ghost doesn't move between algorithm runs
  // =============================================
  const visualizePath = (algo?: string) => {
    const algoToRun = algo ?? algorithm;

    // Stop any existing animation
    if (pathIntervalRef.current) {
      clearInterval(pathIntervalRef.current);
      pathIntervalRef.current = null;
    }

    // On the FIRST visualization (from PLAYING state), save a frozen snapshot
    // Subsequent visualizations (from PATH_PAUSED) reuse the same snapshot
    let snapGrid: GridType;
    let snapPacman: Entity;
    let snapGhosts: Entity[];

    if (gameState === 'PATH_PAUSED' && frozenGrid && frozenPacman && frozenGhosts) {
      // Reuse existing frozen snapshot — ghost stays put!
      snapGrid = frozenGrid;
      snapPacman = frozenPacman;
      snapGhosts = frozenGhosts;
    } else {
      // First time: snapshot the current live state and freeze it
      snapGrid = gridRef.current.map(row => [...row]);
      snapPacman = { ...pacmanRef.current };
      snapGhosts = ghostsRef.current.map(g => ({ ...g }));
      setFrozenGrid(snapGrid);
      setFrozenPacman(snapPacman);
      setFrozenGhosts(snapGhosts);
    }

    setGameState('PATH_PAUSED');
    setPath([]);
    setVisited([]);

    const startTime = performance.now();
    let result: PathResult;
    const startObj = { x: snapGhosts[0].x, y: snapGhosts[0].y };
    const endObj = { x: snapPacman.x, y: snapPacman.y };

    switch (algoToRun) {
      case "BFS": result = bfs(snapGrid, startObj, endObj); break;
      case "DFS": result = dfs(snapGrid, startObj, endObj); break;
      case "A*": result = aStar(snapGrid, startObj, endObj); break;
      default: result = bfs(snapGrid, startObj, endObj);
    }

    const endTime = performance.now();
    const stats = {
      algorithm: algoToRun,
      stepsTaken: result.path.length,
      nodesVisited: result.visited.length,
      executionTimeMs: (endTime - startTime).toFixed(2),
      success: result.success,
    };
    setRunStats(stats);
    
    // Add to history (keep last 5) — store full path+visited for replay
    const historyEntry = { ...stats, path: result.path, visited: result.visited };
    setRunHistory(prev => [historyEntry, ...prev].slice(0, 5));

    visitedQueueRef.current = [...result.visited];
    pathQueueRef.current = [...result.path];

    pathIntervalRef.current = setInterval(() => {
      if (visitedQueueRef.current.length > 0) {
        const next = visitedQueueRef.current.shift()!;
        setVisited(prev => [...prev, next]);
      } else if (pathQueueRef.current.length > 0) {
        const next = pathQueueRef.current.shift()!;
        setPath(prev => [...prev, next]);
      } else {
        if (pathIntervalRef.current) {
          clearInterval(pathIntervalRef.current);
          pathIntervalRef.current = null;
        }
        createRun.mutate({
          algorithm: stats.algorithm,
          stepsTaken: stats.stepsTaken,
          nodesVisited: stats.nodesVisited,
          executionTimeMs: parseFloat(stats.executionTimeMs),
          success: result.success,
        });
      }
    }, animationSpeed);
  };

  const resumeGame = () => {
    if (pathIntervalRef.current) {
      clearInterval(pathIntervalRef.current);
      pathIntervalRef.current = null;
    }
    // Restore live positions from frozen snapshot before resuming
    if (frozenPacman) setPacman(frozenPacman);
    if (frozenGhosts) setGhosts(frozenGhosts);
    if (frozenGrid) setGrid(frozenGrid);
    setPath([]);
    setVisited([]);
    setFrozenPacman(null);
    setFrozenGhosts(null);
    setFrozenGrid(null);
    visitedQueueRef.current = [];
    pathQueueRef.current = [];
    setGameState('PLAYING');
  };

  // Instantly show a previously computed result from the session log
  const restoreRun = (historyEntry: any) => {
    // Stop any running animation
    if (pathIntervalRef.current) {
      clearInterval(pathIntervalRef.current);
      pathIntervalRef.current = null;
    }
    visitedQueueRef.current = [];
    pathQueueRef.current = [];

    const savedPath: Point[] = historyEntry.path ?? [];
    const savedVisited: Point[] = historyEntry.visited ?? [];
    const { path: _p, visited: _v, ...stats } = historyEntry;

    // First batch: clear and update stats/gameState
    setPath([]);
    setVisited([]);
    setRunStats(stats);
    setGameState('PATH_PAUSED');

    // Second batch (next frame): load the full path+visited
    // Separate setTimeout ensures the clear render finishes before loading
    setTimeout(() => {
      setVisited([...savedVisited]);
      setPath([...savedPath]);
    }, 20);
  };

  const handleSaveMaze = () => {
    if (!mazeName.trim()) return;
    createMaze.mutate(
      {
        name: mazeName.trim(),
        gridData: grid.map(row => row.map(c => (c === CELL.WALL ? CELL.WALL : CELL.EMPTY))),
      },
      { onSuccess: () => { setIsSaveDialogOpen(false); setMazeName(""); } }
    );
  };

  const loadMaze = (mazeId: string) => {
    const maze = savedMazes?.find(m => m.id.toString() === mazeId);
    if (!maze) return;
    const loadedGrid = maze.gridData as GridType;

    // Normalize to full ROWS × COLS — pad smaller saved maps with PELLET cells
    const fullGrid: GridType = Array.from({ length: ROWS }, (_, y) =>
      Array.from({ length: COLS }, (_, x) => {
        const row = loadedGrid[y];
        if (!row) return CELL.PELLET;
        const cell = row[x];
        if (cell === undefined) return CELL.PELLET;
        return cell === CELL.WALL ? CELL.WALL : CELL.PELLET;
      })
    );

    // Place spawn and goal within the full grid
    if (fullGrid[1]) fullGrid[1][1] = CELL.EMPTY;
    if (fullGrid[ROWS - 2]) fullGrid[ROWS - 2][COLS - 2] = CELL.EMPTY;

    setGrid(fullGrid);
    setPacman({ x: 1, y: 1, dir: { x: 1, y: 0 }, nextDir: { x: 1, y: 0 } });
    setGhosts([{ x: COLS - 2, y: ROWS - 2, dir: { x: -1, y: 0 }, color: '#ef4444' }]);
    setScore(0);
    setPath([]);
    setVisited([]);
    setRunStats({ stepsTaken: 0, nodesVisited: 0, executionTimeMs: "0", algorithm: "", success: true });
    setRunHistory([]);
    setGameState('READY');
    if (pathIntervalRef.current) clearInterval(pathIntervalRef.current);
    setFrozenPacman(null);
    setFrozenGhosts(null);
    setFrozenGrid(null);
  };

  const displayPacman = frozenPacman ?? pacman;
  const displayGhosts = frozenGhosts ?? ghosts;

  const statusColor = {
    READY: "text-blue-400",
    PLAYING: "text-green-400",
    GAME_OVER: "text-red-500",
    PATH_PAUSED: "text-yellow-400",
  }[gameState];

  const statusLabel = {
    READY: "READY",
    PLAYING: "PLAYING",
    GAME_OVER: "GAME OVER",
    PATH_PAUSED: "VISUALIZING",
  }[gameState];

  return (
    <div className="min-h-screen p-3 md:p-5 flex flex-col gap-4 max-w-[1600px] mx-auto">
      <div className="crt-overlay" />

      {/* HEADER */}
      <header className="flex flex-col md:flex-row justify-between items-center gap-3">
        <div>
          <h1 className="text-3xl md:text-5xl text-primary glow-text mb-1 animate-pulse">
            PAC-FINDER
          </h1>
          <p className="font-mono text-muted-foreground text-xs uppercase tracking-widest flex items-center gap-6">
            <span>SCORE: <span className="text-white font-bold text-sm">{score}</span></span>
            <span>STATUS: <span className={cn("font-bold text-sm", statusColor)}>{statusLabel}</span></span>
            {gameState === 'PATH_PAUSED' && (
              <span className="text-muted-foreground">
                ALGO: <span className="text-primary font-bold">{runStats.algorithm || algorithm}</span>
              </span>
            )}
          </p>
        </div>

        <div className="flex gap-3 items-center">
          <Select onValueChange={loadMaze}>
            <SelectTrigger className="w-[160px] bg-black border-primary text-primary font-mono text-xs h-9">
              <SelectValue placeholder="LOAD MAP..." />
            </SelectTrigger>
            <SelectContent className="bg-black border-primary text-primary font-mono">
              {savedMazes?.map(maze => (
                <SelectItem key={maze.id} value={maze.id.toString()}>{maze.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Dialog open={isSaveDialogOpen} onOpenChange={setIsSaveDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="bg-black text-secondary border-secondary hover:bg-secondary/20 h-9 font-mono text-xs">
                <Save className="mr-2 w-3 h-3" /> SAVE MAP
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-black border-2 border-primary text-primary font-mono">
              <DialogHeader>
                <DialogTitle className="font-['Press_Start_2P'] text-sm mb-4">SAVE CONFIGURATION</DialogTitle>
              </DialogHeader>
              <Input
                placeholder="ENTER MAZE NAME..."
                className="bg-gray-900 border-primary text-white"
                value={mazeName}
                onChange={e => setMazeName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSaveMaze()}
              />
              <Button onClick={handleSaveMaze} className="w-full mt-4 bg-primary text-black hover:bg-primary/80 font-bold">
                CONFIRM WRITE
              </Button>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      {/* MAIN LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1">

        {/* LEFT PANEL */}
        <div className="lg:col-span-2 space-y-4">
          <ArcadeCard title="ALGORITHM" borderColor="primary">
            <div className="space-y-2 font-mono text-sm">
              {["BFS", "DFS", "A*"].map(algo => (
                <button
                  key={algo}
                  onClick={() => {
                    setAlgorithm(algo);
                    // User must click VISUALIZE / RE-RUN button to trigger — avoids double-compute
                  }}
                  className={cn(
                    "w-full flex items-center justify-between px-3 py-2.5 text-xs border transition-all duration-150",
                    algorithm === algo
                      ? "bg-primary text-black border-primary font-bold shadow-[0_0_12px_yellow]"
                      : "bg-transparent text-primary border-primary/40 hover:border-primary hover:bg-primary/10"
                  )}
                >
                  <span>{algo}</span>
                  {algorithm === algo && <ChevronRight className="w-3 h-3" />}
                </button>
              ))}
              <div className="mt-2 p-2 border border-primary/20 rounded text-[10px] text-muted-foreground">
                {algorithm === "BFS" && "Explores all directions equally. Guarantees shortest path."}
                {algorithm === "DFS" && "Dives deep first. Not guaranteed shortest path."}
                {algorithm === "A*" && "Uses heuristic to aim for goal. Fastest and optimal."}
              </div>
            </div>
          </ArcadeCard>

          <ArcadeCard title="SETTINGS" borderColor="primary">
            <div className="space-y-4 pt-2">
              <div className="flex justify-between items-center text-xs font-bold text-primary mb-2">
                <span>ANIM SPEED</span>
                <span>{animationSpeed}ms</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                step="10"
                value={animationSpeed}
                onChange={(e) => setAnimationSpeed(Number(e.target.value))}
                className="w-full accent-primary"
              />

              <Button
                variant="outline"
                size="sm"
                onClick={() => setAutoObstacles(!autoObstacles)}
                className={cn(
                  "w-full text-xs transition-colors",
                  autoObstacles ? "bg-red-900/50 text-red-400 border-red-500/50" : "text-muted-foreground"
                )}
              >
                <Zap className="w-3 h-3 mr-2" />
                HAZARDS {autoObstacles ? 'ON' : 'OFF'}
              </Button>

              {autoObstacles && (
                <div className="pt-2 animate-in fade-in slide-in-from-top-1">
                  <div className="flex justify-between items-center text-[10px] uppercase font-bold text-red-400 mb-2">
                    <span>SPAWN RATE</span>
                    <span>{(hazardSpeed / 1000).toFixed(1)}s</span>
                  </div>
                  <input
                    type="range"
                    min="500"
                    max="5000"
                    step="500"
                    value={5500 - hazardSpeed} // Invert slider visually: right = faster (lower interval)
                    onChange={(e) => setHazardSpeed(5500 - Number(e.target.value))}
                    className="w-full accent-red-500"
                  />
                  <div className="flex justify-between mt-1 text-[8px] text-muted-foreground">
                    <span>SLOW</span>
                    <span>FAST</span>
                  </div>
                </div>
              )}
            </div>
          </ArcadeCard>

          <ArcadeCard title="LEGEND" borderColor="primary">
            <div className="space-y-2 font-mono text-[10px] text-muted-foreground">
              <div className="flex items-center gap-2"><Ghost className="w-3 h-3 text-red-500" /> GHOST (start)</div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 bg-yellow-400 rounded-full shadow-[0_0_4px_yellow]" /> PACMAN (goal)</div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 border border-blue-500 bg-blue-900" /> WALL</div>
              <div className="flex items-center gap-2"><div className="w-2 h-2 bg-yellow-200 rounded-full" /> PELLET</div>
              <div className="flex items-center gap-2"><div className="w-2 h-2 bg-cyan-400 rounded-full" /> VISITED</div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 bg-green-400 rounded-full shadow-[0_0_4px_green]" /> PATH</div>
            </div>
          </ArcadeCard>
        </div>

        {/* CENTER GRID */}
        <div className="lg:col-span-8 flex flex-col items-center justify-center select-none relative">
          {gameState === 'GAME_OVER' && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm rounded-lg">
              <div className="border-2 border-red-500 bg-black/90 p-8 rounded-lg max-w-sm w-full mx-4 shadow-[0_0_40px_red] text-center font-mono">
                <h2 className="text-3xl font-extrabold text-red-500 font-['Press_Start_2P'] drop-shadow-[0_0_20px_red] animate-pulse mb-1">
                  GAME OVER
                </h2>
                <p className="text-red-400/60 text-[10px] tracking-widest mb-6">THE GHOST GOT YOU</p>

                <div className="border border-yellow-600/40 bg-yellow-900/10 rounded p-3 mb-4">
                  <div className="text-xs text-muted-foreground mb-1">FINAL SCORE</div>
                  <div className="text-4xl font-bold text-yellow-400 glow-text">{score}</div>
                </div>

                {runStats.algorithm && (
                  <div className="border border-primary/30 bg-primary/5 rounded p-3 mb-5 text-left space-y-2">
                    <div className="text-[10px] text-muted-foreground tracking-widest mb-2">LAST PATHFINDING RUN</div>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">ALGORITHM</span>
                      <span className="text-primary font-bold">{runStats.algorithm}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">PATH LENGTH</span>
                      <span className="text-green-400 font-bold">{runStats.stepsTaken} steps</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">NODES VISITED</span>
                      <span className="text-cyan-400 font-bold">{runStats.nodesVisited}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">TIME</span>
                      <span className="text-purple-400 font-bold">{runStats.executionTimeMs}ms</span>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <button
                    onClick={() => resetGame(true)}
                    className="w-full py-3 text-xs font-bold tracking-widest border-2 border-green-400 bg-green-700 hover:bg-green-500 text-white transition-all shadow-[0_0_12px_#16a34a] hover:shadow-[0_0_20px_#22c55e]"
                  >
                    ↺ RESTART (KEEP WALLS)
                  </button>
                  <button
                    onClick={() => resetGame(false)}
                    className="w-full py-2 text-xs tracking-widest border border-gray-600 text-gray-400 hover:border-gray-400 hover:text-white transition-all"
                  >
                    FRESH START
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Algorithm switching hint when in PATH_PAUSED */}
          {gameState === 'PATH_PAUSED' && (
            <div className="mb-2 text-xs font-mono text-yellow-400/80 animate-pulse text-center">
              ↑ Click any algorithm button to compare — positions are frozen! ↑
            </div>
          )}

          <Grid
            grid={grid}
            path={path}
            visited={visited}
            onCellClick={handleCellClick}
            isRunning={gameState === 'PLAYING' || gameState === 'PATH_PAUSED'}
            pacmanPos={displayPacman}
            ghostsPos={displayGhosts}
            algorithm={runStats.algorithm || algorithm}
          />

          {/* Action Buttons Below Grid */}
          <div className="mt-4 flex gap-3 flex-wrap justify-center">
            <Button
              disabled={gameState === 'PLAYING' || gameState === 'PATH_PAUSED'}
              onClick={() => gameState === 'GAME_OVER' ? resetGame(true) : setGameState('PLAYING')}
              className="font-mono border-2 h-10 px-5 text-xs tracking-widest bg-green-700 hover:bg-green-500 text-white border-green-400 shadow-[0_0_10px_#16a34a] disabled:opacity-30 disabled:shadow-none"
            >
              <Play className="mr-2 w-4 h-4" />
              {gameState === 'GAME_OVER' ? 'RESTART GAME' : 'START GAME'}
            </Button>

            <Button
              disabled={gameState !== 'PLAYING' && gameState !== 'READY' && gameState !== 'PATH_PAUSED'}
              onClick={() => visualizePath(algorithm)}
              className="font-mono border-2 h-10 px-5 text-xs tracking-widest font-bold bg-yellow-600 hover:bg-yellow-400 text-black border-yellow-400 shadow-[0_0_12px_#ca8a04] disabled:opacity-30 disabled:shadow-none"
            >
              <Eye className="mr-2 w-4 h-4" />
              {gameState === 'PATH_PAUSED' ? `RE-RUN ${algorithm}` : `VISUALIZE ${algorithm}`}
            </Button>

            <Button
              disabled={gameState !== 'PATH_PAUSED'}
              onClick={resumeGame}
              className="font-mono border-2 h-10 px-5 text-xs tracking-widest bg-blue-700 hover:bg-blue-500 text-white border-blue-400 shadow-[0_0_10px_#2563eb] disabled:opacity-30 disabled:shadow-none"
            >
              <Play className="mr-2 w-4 h-4" /> RESUME GAME
            </Button>

            <Button
              variant="outline"
              onClick={() => resetGame(false)}
              className="border-red-600 text-red-400 hover:bg-red-900/20 font-mono text-xs h-10"
            >
              <RotateCcw className="mr-1 w-3 h-3" /> RESET
            </Button>

            <Button
              variant="outline"
              disabled={gameState !== 'READY'}
              onClick={() => {
                const newGrid = grid.map(row => [...row]);
                newGrid.forEach((row, y) => row.forEach((_, x) => {
                  if (
                    Math.random() > 0.8 &&
                    newGrid[y][x] === CELL.PELLET &&
                    !(x === pacman.x && y === pacman.y) &&
                    !ghosts.some(g => g.x === x && g.y === y)
                  ) newGrid[y][x] = CELL.WALL;
                }));
                setGrid(newGrid);
              }}
              className="border-purple-600 text-purple-400 hover:bg-purple-900/20 font-mono text-xs h-10 disabled:opacity-30"
            >
              <Shuffle className="mr-1 w-3 h-3" /> RANDOM WALLS
            </Button>
          </div>

          <div className="mt-3 p-2 border border-blue-800/50 bg-blue-900/10 text-[10px] font-mono text-blue-300 rounded text-center">
            <span className="text-white font-bold">HOW TO PLAY: </span>
            <span className="text-yellow-400">ARROW KEYS</span> to move Pac-Man •{" "}
            <span className="text-green-400">Click cells</span> in READY/VISUALIZING mode to build walls •{" "}
            Switch algorithms <span className="text-yellow-400">freely</span> while visualizing!
          </div>
        </div>

        {/* RIGHT STATS */}
        <div className="lg:col-span-2">
          <StatsDisplay currentRun={runStats} history={runHistory} status={statusLabel} onSelectRun={restoreRun} />
        </div>

      </div>
    </div>
  );
}
