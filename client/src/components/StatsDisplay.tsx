import { Run } from "@shared/schema";
import { ArcadeCard } from "./ArcadeCard";
import { Trophy, Activity, Footprints, Clock } from "lucide-react";

interface StatsDisplayProps {
  currentRun: Partial<Run> | null;
  status: string;
}

export function StatsDisplay({ currentRun, status }: StatsDisplayProps) {
  return (
    <ArcadeCard title="SYSTEM MONITOR" borderColor="secondary" className="h-full">
      <div className="space-y-4 font-mono text-sm">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <span className="text-muted-foreground flex items-center gap-2">
            <Activity className="w-4 h-4" /> STATUS
          </span>
          <span className={status === "PATH FOUND!" ? "text-primary animate-pulse" : "text-white"}>
            {status}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-background/50 p-3 border border-border/50">
            <div className="text-xs text-muted-foreground mb-1 flex items-center gap-2">
              <Footprints className="w-3 h-3" /> STEPS
            </div>
            <div className="text-2xl font-bold text-secondary">
              {currentRun?.stepsTaken || 0}
            </div>
          </div>

          <div className="bg-background/50 p-3 border border-border/50">
            <div className="text-xs text-muted-foreground mb-1 flex items-center gap-2">
              <Trophy className="w-3 h-3" /> VISITED
            </div>
            <div className="text-2xl font-bold text-accent">
              {currentRun?.nodesVisited || 0}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-muted-foreground flex items-center gap-2">
            <Clock className="w-4 h-4" /> TIME
          </span>
          <span className="text-primary font-bold">
            {currentRun?.executionTimeMs ? `${currentRun.executionTimeMs}ms` : '--'}
          </span>
        </div>
        
        <div className="mt-4 p-2 bg-primary/10 border border-primary/20 text-center text-xs text-primary/80">
          ALGORITHM: {currentRun?.algorithm || "WAITING..."}
        </div>
      </div>
    </ArcadeCard>
  );
}
