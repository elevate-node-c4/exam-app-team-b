export const WORKER_TASK_TYPES = ["QUIZ_ANALYTICS"] as const;
export type WorkerTaskType = (typeof WORKER_TASK_TYPES)[number];

export interface WorkerRequest {
  requestId: number;
  taskType: WorkerTaskType;
  payload: unknown;
}

/** Worker -> main thread */
export type WorkerResponse =
  | { requestId: number; ok: true; result: unknown }
  | { requestId: number; ok: false; error: string };

export function isWorkerResponse(value: unknown): value is WorkerResponse {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.requestId === "number" && typeof candidate.ok === "boolean"
  );
}