export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  message: string | null;
  error: string | null;
}

export type WorkflowStatus = "pending" | "running" | "completed" | "failed";

export type AgentStatusType = "pending" | "running" | "completed" | "failed";

export type TabId = "dashboard" | "leaderboard" | "reports" | "visuals";
