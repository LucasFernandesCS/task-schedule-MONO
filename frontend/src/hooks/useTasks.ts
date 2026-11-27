import { useQuery } from "@tanstack/react-query";
import { api } from "../services/api";
import type { Task } from "../types";
export function useTasks(section: "assigned" | "overdue") {
  return useQuery({
    queryKey: ["tasks", section],
    queryFn: async ({ signal }) =>
      (await api.get<Task[]>("/tasks/" + section, { signal })).data,
    refetchInterval: 60000,
    retry: false,
  });
}
