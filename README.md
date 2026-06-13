# Pacman Path Finder: Adaptive Pathfinding in Dynamic Mazes

An interactive, premium web-based visualization tool that benchmarks and compares classic graph traversal algorithms (BFS, DFS, and A*) in dynamic maze environments. Built with a modern TypeScript/React frontend and a robust Node.js backend.

## 🚀 Live Demo & Interface

The application features a responsive control panel and an interactive grid showing:
- **Real-Time Step-by-Step Traversal**: Watch nodes get visited, tracked, and backtracked.
- **Shortest Path Determination**: The final path is drawn with custom Pacman-themed styling once found.
- **Dynamic Hazards**: Toggleable hazards that spawn random blockages at custom, user-adjustable rates (from 0.5s to 5s).
- **Classic Map Layouts**: Instantly load pre-designed configurations such as *Classic Box*, *Corridor*, *Empty Grid*, or design your own custom maze.

---

## 🧠 Algorithms Implemented

| Algorithm | Strategy | Optimal? | Complete? | Heuristic / Behavior |
|-----------|----------|----------|-----------|----------------------|
| **BFS** (Breadth-First Search) | Level-by-level queue expansion | **Yes** (unweighted) | **Yes** | Guarantees the shortest path; explores uniformly in all directions. |
| **DFS** (Depth-First Search) | Deep branch stack expansion | **No** | **Yes** (finite grid) | Explores as deep as possible before backtracking; fast but often suboptimal. |
| **A\*** (A-Star Search) | Heuristic-guided priority queue | **Yes** | **Yes** | Uses Manhattan distance heuristic to guide pathfinding efficiently towards the goal. |

---

## 🛠️ Tech Stack

### Frontend
- **Framework**: React 18 & TypeScript
- **Bundler**: Vite
- **Styling**: TailwindCSS & Radix UI (Glassmorphic dark-themed layout)
- **Animations**: Framer Motion for smooth UI transitions and hazard slider reveals
- **Data Visualization**: Recharts (for performance and path metric comparison charts)
- **State Management**: TanStack React Query

### Backend
- **Server**: Express.js & Node.js
- **Database / ORM**: Prisma & Drizzle ORM (configured for PostgreSQL / local database storage)
- **Execution / Tooling**: tsx (TypeScript Execute)

---

## ⚙️ How to Run Locally

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed (v18+ recommended).

### Installation
1. Clone the repository and navigate to the directory:
   ```bash
   cd pacman
   ```
2. Install all dependencies:
   ```bash
   npm install
   ```

### Running the Application
To run the server and frontend concurrently in development mode:
```bash
npm run dev
```

Open your browser and navigate to:
👉 **[http://localhost:5000](http://localhost:5000)** (or the port specified in the terminal).

### Other Available Scripts
- `npm run build`: Bundles the application for production.
- `npm run start`: Starts the production server.
- `npm run check`: Performs TypeScript compilation checks.

---

## 👥 Author

**Nithin Kamalakannan**
- **LinkedIn**: [Nithin Kamalakannan](https://linkedin.com/in/knithin718)
- **GitHub**: [@nithin718](https://github.com/nithin718)
