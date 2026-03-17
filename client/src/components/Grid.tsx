import { CELL, GridType, Point } from "@/lib/pathfinding";
import { cn } from "@/lib/utils";
import { Ghost } from "lucide-react";

interface GridProps {
  grid: GridType;
  path: Point[];
  visited: Point[];
  onCellClick: (x: number, y: number) => void;
  isRunning: boolean;
  pacmanPos?: { x: number; y: number; dir: { x: number; y: number } };
  ghostsPos?: { x: number; y: number; color?: string; isScared?: boolean }[];
  algorithm?: string;
}

function getArrow(from: Point, to: Point): string {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (dx === 1 && dy === 0) return "→";
  if (dx === -1 && dy === 0) return "←";
  if (dx === 0 && dy === 1) return "↓";
  if (dx === 0 && dy === -1) return "↑";
  return "·";
}

function buildArrowMap(path: Point[]): Map<string, string> {
  const map = new Map<string, string>();
  for (let i = 0; i < path.length; i++) {
    const cur = path[i];
    if (i < path.length - 1) {
      map.set(`${cur.x},${cur.y}`, getArrow(cur, path[i + 1]));
    } else if (i > 0) {
      map.set(`${cur.x},${cur.y}`, getArrow(path[i - 1], cur));
    } else {
      map.set(`${cur.x},${cur.y}`, "●");
    }
  }
  return map;
}

// Search wave is always purple — final path is always yellow
function getAlgoTheme(_algorithm?: string) {
  return {
    bg: "bg-purple-600/30",
    border: "border-purple-400/50",
    dotColor: "#a855f7",
    glow: "0 0 6px #a855f7",
  };
}

export function Grid({ grid, path, visited, onCellClick, isRunning, pacmanPos, ghostsPos, algorithm }: GridProps) {
  const visitedSet = new Set(visited.map(p => `${p.x},${p.y}`));
  const arrowMap = buildArrowMap(path);
  const theme = getAlgoTheme(algorithm);

  if (!grid || grid.length === 0 || !grid[0]) {
    return <div className="text-white font-mono">INITIALIZING GRID...</div>;
  }

  return (
    <div
      className="grid gap-[2px] bg-black p-2 rounded border-4 border-double border-blue-600 shadow-[0_0_20px_blue]"
      style={{
        gridTemplateColumns: `repeat(${grid[0].length}, 1fr)`,
        aspectRatio: `${grid[0].length}/${grid.length}`
      }}
    >
      {grid.map((row, y) =>
        row.map((cellValue, x) => {
          const key = `${x},${y}`;
          const arrow = arrowMap.get(key);
          const isPathCell = arrow !== undefined;
          const isVisitedCell = visitedSet.has(key) && !isPathCell;
          const hasPacman = pacmanPos?.x === x && pacmanPos?.y === y;
          const ghostHere = ghostsPos?.find(g => g.x === x && g.y === y);

          let content = null;
          let bgColor = "bg-black";
          let borderColor = "border-gray-900";
          let extraStyle: React.CSSProperties = {};

          if (cellValue === CELL.WALL) {
            bgColor = "bg-blue-900";
            borderColor = "border-blue-500";
            content = <div className="w-full h-full border-2 border-blue-400 opacity-70 shadow-[0_0_10px_blue]" />;
          } else if (hasPacman) {
            let rotate = 0;
            if (pacmanPos!.dir.x === 1) rotate = 0;
            else if (pacmanPos!.dir.x === -1) rotate = 180;
            else if (pacmanPos!.dir.y === 1) rotate = 90;
            else if (pacmanPos!.dir.y === -1) rotate = 270;
            content = (
              <div
                className="relative w-full h-full flex items-center justify-center z-20 transition-transform duration-100"
                style={{ transform: `rotate(${rotate}deg)` }}
              >
                <div className="w-[80%] h-[80%] bg-yellow-400 rounded-full relative shadow-[0_0_10px_yellow]">
                  <div className="absolute top-[20%] right-[20%] w-[15%] h-[15%] bg-black rounded-full z-10" />
                  <div
                    className="absolute top-1/2 right-0 w-[50%] h-[40%] bg-black z-0 origin-right transform -translate-y-1/2"
                    style={{ clipPath: 'polygon(100% 0, 0 50%, 100% 100%)' }}
                  />
                </div>
              </div>
            );
          } else if (ghostHere) {
            content = (
              <div className="relative w-full h-full flex items-center justify-center z-10">
                <Ghost
                  className="animate-bounce"
                  style={{
                    color: ghostHere.isScared ? '#3b82f6' : (ghostHere.color || '#ef4444'),
                    filter: `drop-shadow(0 0 8px ${ghostHere.isScared ? 'blue' : (ghostHere.color || 'red')})`
                  }}
                  size={24}
                />
              </div>
            );
          } else if (isPathCell) {
            // Final path — bright yellow glowing arrows
            bgColor = "bg-yellow-500/20";
            borderColor = "border-yellow-400/60";
            content = (
              <div
                className="w-full h-full flex items-center justify-center font-bold leading-none select-none text-yellow-300"
                style={{ fontSize: "clamp(5px, 1.1vw, 14px)", textShadow: "0 0 8px #facc15, 0 0 2px #facc15" }}
              >
                {arrow}
              </div>
            );
          } else if (isVisitedCell) {
            // Search wave — algorithm-specific color, solid filled with a dot in center
            bgColor = theme.bg;
            borderColor = theme.border;
            content = (
              <div
                className="w-[40%] h-[40%] rounded-full z-0"
                style={{ backgroundColor: theme.dotColor, boxShadow: theme.glow }}
              />
            );
          } else if (cellValue === CELL.PELLET) {
            content = <div className="w-[4px] h-[4px] bg-yellow-200/80 rounded-full shadow-[0_0_4px_white] z-0" />;
          } else if (cellValue === CELL.EMPTY) {
            bgColor = "bg-white/[0.04]";
          }

          return (
            <div
              key={key}
              onClick={() => onCellClick(x, y)}
              className={cn(
                "relative aspect-square border flex items-center justify-center cursor-pointer transition-colors duration-150",
                bgColor,
                borderColor,
                cellValue === CELL.EMPTY && !isPathCell && !isVisitedCell && "hover:bg-white/5"
              )}
              style={extraStyle}
            >
              {content}
            </div>
          );
        })
      )}
    </div>
  );
}
