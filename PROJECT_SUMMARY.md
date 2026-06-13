# Pac-Finder: Technical Project Summary

## 1. Vision
A gamified pathfinding visualizer that uses Pac-Man mechanics to teach algorithm behavior.

## 2. Key Technical Features
- **Algorithm Sandbox**: Compare BFS, DFS, and A* on the same grid state.
- **Frozen Snapshot Mechanism**: When "Visualize" is clicked, the positions of Pac-Man (Goal) and Ghosts (Start) are locked. Users can then swap algorithms to see how a different search pattern would have behaved from that exact moment.
- **Dynamic Hazards**: Real-time obstacle spawning during gameplay to test pathfinding adaptability.
- **CRT Aesthetics**: Retro arcade styling using CSS Grid, neon glow effects, and custom scanline overlays.

## 3. Algorithm Details
- **BFS**: Guarantees the shortest path. Explores in an expanding ring.
- **DFS**: Fast but non-optimal. Dives deep into paths, often resulting in "snake-like" paths.
- **A***: Optimized search using Manhattan Distance heuristic. Extremely efficient for point-to-point navigation.
