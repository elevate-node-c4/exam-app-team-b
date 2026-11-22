import { parentPort } from "node:worker_threads";
import { computeQuizAnalytics, type AnalyticsAttemptInput } from "./analytics.compute";
import type { WorkerRequest, WorkerResponse } from "./worker-types";

if (!parentPort) {
  throw new Error("analytics.worker must be started as a worker thread");
}

const port = parentPort;

function handle(request: WorkerRequest): unknown {
  switch (request.taskType) {
    case "QUIZ_ANALYTICS": {
      const payload = request.payload as { attempts: AnalyticsAttemptInput[] };
      return computeQuizAnalytics(payload.attempts);
    }
    default:
      throw new Error(`Unknown task type: ${String(request.taskType)}`);
  }
}

port.on("message", (request: WorkerRequest) => {
  let response: WorkerResponse;
  try {
    response = { requestId: request.requestId, ok: true, result: handle(request) };
  } catch (err: unknown) {
    response = {
      requestId: request.requestId,
      ok: false,
      error: err instanceof Error ? err.message : "Unknown worker error",
    };
  }
  port.postMessage(response);
});