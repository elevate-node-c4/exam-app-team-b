import { extname, join } from "node:path";
import { Worker } from "node:worker_threads";
import { WorkerManager } from "./worker-manager";


function createAnalyticsWorker(): Worker {
  const extension = extname(__filename);
  return new Worker(join(__dirname, `analytics.worker${extension}`));
}

/** Singleton. Nothing is spawned until server.ts calls `.start()`. */
export const analyticsWorkerManager = new WorkerManager(createAnalyticsWorker);
