import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type MazeInput, type RunInput } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

// === MAZES HOOKS ===

export function useMazes() {
  return useQuery({
    queryKey: [api.mazes.list.path],
    queryFn: async () => {
      const res = await fetch(api.mazes.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch mazes");
      return api.mazes.list.responses[200].parse(await res.json());
    },
  });
}

export function useMaze(id: number | null) {
  return useQuery({
    queryKey: [api.mazes.get.path, id],
    enabled: !!id,
    queryFn: async () => {
      if (!id) return null;
      const url = buildUrl(api.mazes.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch maze");
      return api.mazes.get.responses[200].parse(await res.json());
    },
  });
}

export function useCreateMaze() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (data: MazeInput) => {
      const res = await fetch(api.mazes.create.path, {
        method: api.mazes.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
           const error = api.mazes.create.responses[400].parse(await res.json());
           throw new Error(error.message);
        }
        throw new Error("Failed to save maze");
      }
      return api.mazes.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.mazes.list.path] });
      toast({
        title: "MAZE SAVED",
        description: "Data successfully written to memory banks.",
        className: "bg-green-900 border-green-500 text-green-100 font-mono",
      });
    },
    onError: (err) => {
      toast({
        title: "ERROR",
        description: err.message,
        variant: "destructive",
        className: "font-mono",
      });
    }
  });
}

// === RUNS HOOKS ===

export function useRuns() {
  return useQuery({
    queryKey: [api.runs.list.path],
    queryFn: async () => {
      const res = await fetch(api.runs.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch runs");
      return api.runs.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateRun() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (data: RunInput) => {
      const res = await fetch(api.runs.create.path, {
        method: api.runs.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to save run stats");
      return api.runs.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.runs.list.path] });
      toast({
        title: "RUN ANALYZED",
        description: "Performance metrics archived.",
        className: "bg-blue-900 border-blue-500 text-blue-100 font-mono",
      });
    }
  });
}
