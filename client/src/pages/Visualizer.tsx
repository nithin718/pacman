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
import { bfs, dfs, aStar, CELL, GridType, Point, PathResult } from "@/lib/pathfinding";
import { Play, Pause, RotateCcw, Save, Download, Shuffle, Zap, Ghost } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

// Constants
const ROWS = 10;
const COLS = 20;
const DEFAULT_SPEED = 50; // ms

// --- PAGE COMPONENT ---

export default function Visualizer() {
  // State
  const [grid, setGrid] = useState<GridType>([]);
  const [startPos, setStartPos] = useState<Point>({ x: 1, y: 1 });
  const [endPos, setEndPos] = useState<Point>({ x: COLS - 2, y: ROWS - 2 });
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [speed, setSpeed] = useState(DEFAULT_SPEED);
  const [algorithm, setAlgorithm] = useState("BFS");
  const [path, setPath] = useState<Point[]>([]);
  const [visited, setVisited] = useState<Point[]>([]);
  const [status, setStatus] = useState("READY");
  const [runStats, setRunStats] = useState({ stepsTaken: 0, nodesVisited: 0, executionTimeMs: 0, algorithm: "" });
  const [autoObstacles, setAutoObstacles] = useState(false);
  const [mazeName, setMazeName] = useState("");
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);

  // Queries & Mutations
  const { data: savedMazes } = useMazes();
  const createMaze = useCreateMaze();
  const createRun = useCreateRun();

  // Refs for animation loop
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const visitedQueue = useRef<Point[]>([]);
  const pathQueue = useRef<Point[]>([]);

  // Initialize Grid
  const resetGrid = useCallback((keepWalls = false) => {
    setGrid(prevGrid => {
      const newGrid: GridType = [];
      for (let y = 0; y < ROWS; y++) {
        const row = [];
        for (let x = 0; x < COLS; x++) {
          if (x === startPos.x && y === startPos.y) row.push(CELL.START);
          else if (x === endPos.x && y === endPos.y) row.push(CELL.END);
          else if (keepWalls && prevGrid[y]?.[x] === CELL.WALL) row.push(CELL.WALL);
          else row.push(CELL.EMPTY);
        }
        newGrid.push(row);
      }
      return newGrid;
    });
    setPath([]);
    setVisited([]);
    setStatus("READY");
    setRunStats({ stepsTaken: 0, nodesVisited: 0, executionTimeMs: 0, algorithm: "" });
    setIsRunning(false);
    setIsPaused(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
  }, [startPos, endPos]);

  // Initial load
  useEffect(() => {
    if (grid.length === 0) resetGrid();
  }, [resetGrid, grid.length]);

  // Handle cell click
  const handleCellClick = (x: number, y: number) => {
    if (isRunning) return;
    if ((x === startPos.x && y === startPos.y) || (x === endPos.x && y === endPos.y)) return;

    const newGrid = [...grid.map(row => [...row])];
    newGrid[y][x] = newGrid[y][x] === CELL.WALL ? CELL.EMPTY : CELL.WALL;
    setGrid(newGrid);
  };

  // Run Algorithm Logic
  const runAlgorithm = () => {
    setIsRunning(true);
    setStatus("CALCULATING...");
    setPath([]);
    setVisited([]);
    
    const startTime = performance.now();
    let result: PathResult;

    // We clone grid to avoid mutation during pure function call if references leak (safety)
    const gridCopy = grid.map(row => [...row]);

    switch (algorithm) {
      case "BFS": result = bfs(gridCopy, startPos, endPos); break;
      case "DFS": result = dfs(gridCopy, startPos, endPos); break;
      case "A*": result = aStar(gridCopy, startPos, endPos); break;
      default: result = bfs(gridCopy, startPos, endPos);
    }

    const endTime = performance.now();
    const executionTime = Math.round(endTime - startTime);

    setRunStats({
      algorithm,
      stepsTaken: result.path.length,
      nodesVisited: result.visited.length,
      executionTimeMs: executionTime
    });

    // Prepare animation queues
    visitedQueue.current = [...result.visited];
    pathQueue.current = [...result.path];
    
    setStatus("SEARCHING...");
    animate();
  };

  const animate = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);

    intervalRef.current = setInterval(() => {
      if (isPaused) return;

      if (visitedQueue.current.length > 0) {
        const next = visitedQueue.current.shift()!;
        setVisited(prev => [...prev, next]);
      } else if (pathQueue.current.length > 0) {
        setStatus("DRAWING PATH...");
        const next = pathQueue.current.shift()!;
        setPath(prev => [...prev, next]);
      } else {
        // Animation complete
        finishRun();
      }
    }, speed); // Use state speed
  };

  // Dynamic Obstacles Logic
  useEffect(() => {
    if (autoObstacles && isRunning && !isPaused) {
       const timer = setInterval(() => {
         // Add random wall somewhere not on path or start/end
         const x = Math.floor(Math.random() * COLS);
         const y = Math.floor(Math.random() * ROWS);
         if (grid[y][x] === CELL.EMPTY && !path.some(p => p.x === x && p.y === y)) {
           const newGrid = [...grid.map(row => [...row])];
           newGrid[y][x] = CELL.WALL;
           setGrid(newGrid);
           // In a real advanced app we would trigger re-pathing here
         }
       }, 2000);
       return () => clearInterval(timer);
    }
  }, [autoObstacles, isRunning, isPaused, grid, path]);


  const finishRun = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setIsRunning(false);
    
    const success = path.length > 0; // Simple check, ideally check result.success
    setStatus(success ? "PATH FOUND!" : "NO PATH POSSIBLE");

    // Save stats
    createRun.mutate({
      algorithm,
      stepsTaken: runStats.stepsTaken,
      nodesVisited: runStats.nodesVisited,
      executionTimeMs: runStats.executionTimeMs,
      success
    });
  };

  const handleSaveMaze = () => {
    if (!mazeName) return;
    createMaze.mutate({
      name: mazeName,
      gridData: grid
    }, {
      onSuccess: () => setIsSaveDialogOpen(false)
    });
  };

  const loadMaze = (mazeId: string) => {
    const maze = savedMazes?.find(m => m.id.toString() === mazeId);
    if (maze) {
      setGrid(maze.gridData as GridType);
      // Reset start/end if they were overwritten by raw grid data, or find them in grid
      // For simplicity, we assume grid load overwrites everything including start/end markers
      // We should probably find them to update state:
      const newGrid = maze.gridData as GridType;
      let s = {x:0, y:0}, e = {x:0, y:0};
      
      newGrid.forEach((row, y) => row.forEach((cell, x) => {
        if (cell === CELL.START) s = {x, y};
        if (cell === CELL.END) e = {x, y};
      }));
      setStartPos(s);
      setEndPos(e);
      setPath([]);
      setVisited([]);
      setStatus("LOADED: " + maze.name);
    }
  };

  // Speed changes update interval
  useEffect(() => {
    if (isRunning && !isPaused && intervalRef.current) {
       clearInterval(intervalRef.current);
       animate(); // Restart with new speed
    }
  }, [speed]);


  return (
    <div className="min-h-screen p-4 md:p-8 flex flex-col gap-6 max-w-7xl mx-auto">
      <div className="crt-overlay" />
      
      {/* HEADER */}
      <header className="flex flex-col md:flex-row justify-between items-center gap-4 mb-4">
        <div>
          <h1 className="text-3xl md:text-5xl text-primary glow-text mb-2">
            PAC-FINDER <span className="text-foreground text-xl md:text-3xl">v1.0</span>
          </h1>
          <p className="font-mono text-muted-foreground text-sm uppercase tracking-widest">
            Neural Network Pathfinding Visualizer
          </p>
        </div>

        <div className="flex gap-4">
           {/* Load Maze Dropdown */}
           <Select onValueChange={loadMaze}>
            <SelectTrigger className="w-[180px] bg-black border-primary text-primary font-mono h-10">
              <SelectValue placeholder="LOAD DATA..." />
            </SelectTrigger>
            <SelectContent className="bg-black border-primary text-primary font-mono">
              {savedMazes?.map(maze => (
                <SelectItem key={maze.id} value={maze.id.toString()}>{maze.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Save Maze Dialog */}
          <Dialog open={isSaveDialogOpen} onOpenChange={setIsSaveDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="btn-arcade bg-black text-secondary border-secondary hover:bg-secondary/20 h-10">
                <Save className="mr-2 w-4 h-4" /> SAVE MAP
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
                onChange={(e) => setMazeName(e.target.value)}
              />
              <Button onClick={handleSaveMaze} className="w-full mt-4 bg-primary text-black hover:bg-primary/80 font-bold">
                CONFIRM WRITE
              </Button>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      {/* MAIN CONTENT GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
        
        {/* LEFT CONTROL PANEL */}
        <div className="lg:col-span-3 space-y-6">
          <ArcadeCard title="CONTROLS" borderColor="primary">
            <div className="space-y-6 font-mono text-sm">
              
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">ALGORITHM SELECT</label>
                <div className="grid grid-cols-3 gap-2">
                  {["BFS", "DFS", "A*"].map(algo => (
                    <button
                      key={algo}
                      onClick={() => setAlgorithm(algo)}
                      className={cn(
                        "px-2 py-2 text-xs border transition-all hover:bg-primary/20",
                        algorithm === algo 
                          ? "bg-primary text-black border-primary font-bold shadow-[0_0_10px_yellow]" 
                          : "bg-transparent text-primary border-primary/50"
                      )}
                    >
                      {algo}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                 <label className="text-xs text-muted-foreground flex justify-between">
                   <span>SPEED CYCLE</span>
                   <span>{speed}ms</span>
                 </label>
                 <Slider 
                   value={[105 - speed]} 
                   min={5} max={100} step={5}
                   onValueChange={(val) => setSpeed(105 - val[0])}
                   className="py-4"
                 />
              </div>

              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">HAZARDS</label>
                <button
                  onClick={() => setAutoObstacles(!autoObstacles)}
                  className={cn(
                    "w-full flex items-center justify-center gap-2 px-4 py-2 border text-xs",
                    autoObstacles 
                      ? "border-accent text-accent bg-accent/10 shadow-[0_0_5px_red] animate-pulse" 
                      : "border-gray-700 text-gray-500 hover:border-gray-500"
                  )}
                >
                  <Zap className="w-3 h-3" />
                  {autoObstacles ? "DYNAMIC OBSTACLES ACTIVE" : "ENABLE DYNAMIC HAZARDS"}
                </button>
              </div>

            </div>
          </ArcadeCard>

          <ArcadeCard title="ACTIONS" borderColor="primary">
             <div className="grid grid-cols-2 gap-3">
               <Button 
                 disabled={isRunning}
                 onClick={runAlgorithm}
                 className="col-span-2 bg-green-600 hover:bg-green-500 text-white font-mono border-2 border-green-400 h-12"
               >
                 <Play className="mr-2 w-4 h-4" /> INITIATE
               </Button>
               
               <Button 
                 variant="outline"
                 onClick={() => resetGrid(true)}
                 className="border-yellow-600 text-yellow-500 hover:bg-yellow-900/20"
               >
                 <RotateCcw className="mr-2 w-4 h-4" /> CLEAR
               </Button>
               
               <Button 
                 variant="outline"
                 onClick={() => {
                   const newGrid = [...grid];
                   newGrid.forEach((row, y) => row.forEach((_, x) => {
                     if (grid[y][x] === CELL.EMPTY && Math.random() > 0.7) {
                        grid[y][x] = CELL.WALL;
                     }
                   }));
                   setGrid([...newGrid]);
                 }}
                 className="border-purple-600 text-purple-500 hover:bg-purple-900/20"
               >
                 <Shuffle className="mr-2 w-4 h-4" /> NOISE
               </Button>
             </div>
          </ArcadeCard>
        </div>

        {/* CENTER GRID */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center min-h-[400px]">
           <Grid 
             grid={grid} 
             path={path} 
             visited={visited} 
             onCellClick={handleCellClick}
             isRunning={isRunning}
           />
           <div className="mt-6 flex gap-8 text-xs font-mono text-muted-foreground">
              <div className="flex items-center gap-2"><Ghost className="w-3 h-3 text-red-500" /> AGENT</div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 bg-yellow-400 rounded-full" /> TARGET</div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 border border-blue-500 bg-blue-900" /> WALL</div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 bg-green-500 rounded-full" /> PATH</div>
           </div>
        </div>

        {/* RIGHT STATS */}
        <div className="lg:col-span-3">
          <StatsDisplay 
            currentRun={runStats}
            status={status}
          />
        </div>

      </div>
    </div>
  );
}
