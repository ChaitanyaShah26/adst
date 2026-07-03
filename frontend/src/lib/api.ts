const BASE = process.env.NEXT_PUBLIC_API_URL || "/api";

async function fetcher<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, init);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  const json: { success: boolean; data: T; error: string | null } = await res.json();
  if (!json.success) throw new Error(json.error || "Request failed");
  return json.data;
}

export async function uploadFile(file: File) {
  const form = new FormData();
  form.append("file", file);
  return fetcher<{ dataset_id: string }>("/upload", { method: "POST", body: form });
}

export async function startAnalysis(dataset_id: string) {
  return fetcher<{ workflow_id: string; status: string }>("/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dataset_id }),
  });
}

export async function fetchWorkflow(workflow_id: string) {
  return fetcher(`/workflows/${workflow_id}`);
}

export async function fetchAgents(workflow_id: string) {
  return fetcher(`/agents/${workflow_id}`);
}

export async function fetchDashboard(dataset_id: string) {
  return fetcher(`/dashboard/${dataset_id}`);
}

export async function fetchModels(dataset_id: string) {
  return fetcher(`/models/${dataset_id}`);
}

export async function fetchReports(dataset_id: string) {
  return fetcher(`/reports/${dataset_id}`);
}

export async function fetchVisualizations(dataset_id: string) {
  return fetcher(`/visualizations/${dataset_id}`);
}
