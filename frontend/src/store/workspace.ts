import { create } from "zustand";
import type { TabId } from "@/types";

interface WorkspaceState {
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  activeTab: "dashboard",
  setActiveTab: (tab) => set({ activeTab: tab }),
}));
