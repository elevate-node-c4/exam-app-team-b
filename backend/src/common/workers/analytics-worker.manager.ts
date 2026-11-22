import { extname, join } from "node:path";
import { Worker } from "node:worker_threads";
import { WorkerManager } from "./worker-manager";


function createAnalyticsWorker(): Worker {
  const extension = extname(__filename);
  const workerPath = join(__dirname, `analytics.worker${extension}`);

  if (extension === ".ts") {
    return new Worker(
      `require("tsx/cjs"); require(${JSON.stringify(workerPath)});`,
      { eval: true, execArgv: [] },
    );
  }

  return new Worker(workerPath);
}

/** Singleton. Nothing is spawned until server.ts calls `.start()`. */
export const analyticsWorkerManager = new WorkerManager(createAnalyticsWorker);
