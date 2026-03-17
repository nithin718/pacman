import { ArcadeCard } from "./ArcadeCard";
import { Trophy, Activity, Footprints, Clock, BookOpen, Cpu, BarChart3, Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatsDisplayProps {
  currentRun: any;
  history?: any[];
  status: string;
  onSelectRun?: (entry: any) => void;
}

const ALGO_INFO: Record<string, { desc: string; time: string; space: string }> = {
  "BFS": {
    desc: "Explores equally in all directions. Spreads like a water wave.",
    time: "O(V + E)",
    space: "O(V)"
  },
  "DFS": {
    desc: "Plunges as deep as possible before backtracking. Like a snake.",
    time: "O(V + E)",
    space: "O(V)"
  },
  "A*": {
    desc: "Uses a heuristic (distance to goal) to aim directly at the target.",
    time: "O(E)",
    space: "O(V)"
  }
};

export function StatsDisplay({ currentRun, history = [], status, onSelectRun }: StatsDisplayProps) {
  const activeAlgo = currentRun?.algorithm || "BFS";
  const info = ALGO_INFO[activeAlgo] || ALGO_INFO["BFS"];

  return (
    <ArcadeCard title="SYSTEM MONITOR" borderColor="secondary" className="h-full flex flex-col">
      <div className="space-y-4 font-mono text-sm flex-1 flex flex-col">
        
        {/* Top Status */}
        <div className="flex items-center justify-between border-b border-border/50 pb-2">
          <span className="text-muted-foreground flex items-center gap-2 text-xs">
            <Activity className="w-4 h-4" /> STATUS
          </span>
          <span className={cn(
            "text-xs font-bold tracking-widest",
            status.includes("VISUALIZING") ? "text-yellow-400 animate-pulse" : 
            status.includes("READY") ? "text-blue-400" : 
            status.includes("GAME OVER") ? "text-red-500" :
            "text-green-400"
          )}>
            {status}
          </span>
        </div>

        {/* Live Metrics */}
        {(currentRun?.algorithm || status.includes("VISUALIZING")) ? (
          <div className="space-y-2">
            <div className="text-[10px] text-muted-foreground tracking-widest flex items-center justify-between">
              <span>ACTIVE SCAN</span>
              <span className="text-primary font-bold">{currentRun.algorithm}</span>
            </div>

            {/* PATH NOT FOUND banner */}
            {currentRun.algorithm && currentRun.success === false && (
              <div className="flex items-center justify-center gap-2 py-2 px-3 rounded border border-red-500/60 bg-red-900/20 animate-pulse">
                <span className="text-red-400 font-bold text-xs tracking-widest">⚠ PATH NOT FOUND</span>
              </div>
            )}
            
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-green-900/10 p-2 border border-green-500/30 rounded">
                <div className="text-[10px] text-green-500/70 mb-1 flex justify-between">
                  <span>PATH</span><Footprints className="w-3 h-3" />
                </div>
                <div className="text-xl font-bold text-green-400">
                  {currentRun.stepsTaken || 0}
                </div>
              </div>

              <div className="bg-cyan-900/10 p-2 border border-cyan-500/30 rounded">
                <div className="text-[10px] text-cyan-500/70 mb-1 flex justify-between">
                  <span>VISITED</span><Trophy className="w-3 h-3" />
                </div>
                <div className="text-xl font-bold text-cyan-400">
                  {currentRun.nodesVisited || 0}
                </div>
              </div>
            </div>

            <div className="bg-purple-900/10 p-2 border border-purple-500/30 rounded flex justify-between items-center">
              <span className="text-[10px] text-purple-500/70 flex items-center gap-1">
                <Clock className="w-3 h-3" /> COMPUTE TIME
              </span>
              <span className="text-sm font-bold text-purple-400">
                {currentRun.executionTimeMs ? `${currentRun.executionTimeMs}ms` : '--'}
              </span>
            </div>
          </div>
        ) : (
          <div className="py-4 text-center border border-dashed border-muted-foreground/30 rounded text-muted-foreground/50 text-xs">
            AWAITING ALGORITHM INITIALIZATION...
          </div>
        )}

        {/* Info DB */}
        <div className="pt-2 border-t border-border/50">
          <div className="flex items-center gap-2 text-xs text-secondary mb-2">
            <BookOpen className="w-4 h-4" /> INTEL: {activeAlgo}
          </div>
          <div className="text-[10px] text-muted-foreground leading-relaxed bg-black/40 p-2 rounded border border-white/5">
            {info.desc}
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <div className="bg-black/40 p-2 rounded border border-white/5 flex flex-col items-center">
              <span className="text-[9px] text-muted-foreground uppercase flex items-center gap-1"><Cpu className="w-3 h-3" /> Time</span>
              <span className="text-xs text-yellow-400 mt-1">{info.time}</span>
            </div>
            <div className="bg-black/40 p-2 rounded border border-white/5 flex flex-col items-center">
              <span className="text-[9px] text-muted-foreground uppercase flex items-center gap-1"><BarChart3 className="w-3 h-3" /> Space</span>
              <span className="text-xs text-blue-400 mt-1">{info.space}</span>
            </div>
          </div>
        </div>

        {/* History Comparison */}
        {history && history.length > 0 && (
          <div className="pt-2 border-t border-border/50 flex-1">
            <div className="flex items-center gap-2 text-xs text-primary mb-2">
              <Info className="w-4 h-4" /> SESSION LOG <span className="text-muted-foreground font-normal ml-1 text-[9px]">(click to view)</span>
            </div>
            <div className="space-y-1.5 max-h-[148px] overflow-y-auto pr-1">
              {history.map((run, i) => (
                <button
                  key={i}
                  onClick={() => onSelectRun?.(run)}
                  className={cn(
                    "w-full text-[10px] flex justify-between items-center p-1.5 rounded border transition-all duration-150",
                    i === 0
                      ? "bg-primary/10 border-primary/30 text-white"
                      : "bg-black/40 border-white/5 text-muted-foreground hover:bg-purple-900/30 hover:border-purple-400/50 hover:text-white cursor-pointer"
                  )}
                >
                  <span className={cn("font-bold w-8 text-left", i === 0 ? "text-yellow-400" : "text-purple-400")}>{run.algorithm}</span>
                  <span className="text-cyan-400/80">{run.nodesVisited} scanned</span>
                  <span className="text-purple-400/80">{run.executionTimeMs}ms</span>
                </button>
              ))}
            </div>
          </div>
        )}

      </div>
    </ArcadeCard>
  );
}
