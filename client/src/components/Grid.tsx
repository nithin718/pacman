import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CELL, GridType, Point } from "@/lib/pathfinding";
import { cn } from "@/lib/utils";
import { Ghost, CircleDot, Database, Play } from "lucide-react";

interface GridProps {
  grid: GridType;
  path: Point[];
  visited: Point[];
  onCellClick: (x: number, y: number) => void;
  isRunning: boolean;
}

export function Grid({ grid, path, visited, onCellClick, isRunning }: GridProps) {
  // We use a flattened index for keys to ensure React reconciles correctly
  // but we render as a grid for CSS simplicity.

  const isVisited = (x: number, y: number) => 
    visited.some(p => p.x === x && p.y === y);
  
  const isPath = (x: number, y: number) => 
    path.some(p => p.x === x && p.y === y);

  if (!grid || grid.length === 0 || !grid[0]) {
    return <div className="text-white font-mono">INITIALIZING GRID...</div>;
  }

  return (
    <div 
      className="grid gap-[2px] bg-gray-900/50 p-2 rounded border-4 border-double border-primary/30"
      style={{
        gridTemplateColumns: `repeat(${grid[0].length}, 1fr)`,
        aspectRatio: `${grid[0].length}/${grid.length}`
      }}
    >
      {grid.map((row, y) => 
        row.map((cellValue, x) => {
          const visitedCell = isVisited(x, y);
          const pathCell = isPath(x, y);
          
          let content = null;
          let bgColor = "bg-black"; // Default empty
          let borderColor = "border-gray-800";
          
          if (cellValue === CELL.WALL) {
            bgColor = "bg-blue-900";
            borderColor = "border-blue-500";
            content = <div className="w-full h-full border-2 border-blue-400 opacity-60 shadow-[0_0_10px_blue]" />;
          } else if (cellValue === CELL.START) {
            bgColor = "bg-red-900/20";
            content = <Ghost className="text-red-500 animate-bounce drop-shadow-[0_0_8px_red]" size={20} />;
          } else if (cellValue === CELL.END) {
            bgColor = "bg-transparent";
            content = (
              <motion.div 
                layoutId="pacman" 
                className="relative w-full h-full flex items-center justify-center"
              >
                <div className="w-[80%] h-[80%] bg-yellow-400 rounded-full relative">
                  <div className="absolute top-[20%] right-[20%] w-[15%] h-[15%] bg-black rounded-full z-10" />
                  <div 
                    className="absolute top-1/2 right-0 w-[50%] h-[40%] bg-black z-0 origin-right transform -translate-y-1/2"
                    style={{ clipPath: 'polygon(100% 0, 0 50%, 100% 100%)' }}
                  />
                </div>
              </motion.div>
            );
          } else if (pathCell) {
            bgColor = "bg-green-500/20";
            borderColor = "border-green-500/50";
            content = <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_#22c55e]" />;
          } else if (visitedCell) {
             bgColor = "bg-yellow-500/10";
             content = <div className="w-1 h-1 rounded-full bg-yellow-500/30" />;
          }

          return (
            <motion.div
              key={`${x}-${y}`}
              initial={false}
              onClick={() => !isRunning && onCellClick(x, y)}
              className={cn(
                "relative aspect-square border flex items-center justify-center cursor-pointer transition-colors duration-200",
                bgColor,
                borderColor,
                cellValue === CELL.EMPTY && "hover:bg-white/5"
              )}
            >
              <AnimatePresence>
                {/* Grid dot for empty cells */}
                {cellValue === CELL.EMPTY && !visitedCell && !pathCell && (
                  <div className="w-0.5 h-0.5 bg-gray-700 rounded-full" />
                )}
                {content}
              </AnimatePresence>
            </motion.div>
          );
        })
      )}
    </div>
  );
}
