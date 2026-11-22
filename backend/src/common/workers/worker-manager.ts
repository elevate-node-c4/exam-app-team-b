import type { Worker } from "node:worker_threads";
import { InternalServerError } from "../errors/app-error";
import {
  isWorkerResponse,
  type WorkerRequest,
  type WorkerTaskType,
} from "./worker-types";

export const DEFAULT_WORKER_TIMEOUT_MS = 30_000;

interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (reason: Error) => void;
  timer: NodeJS.Timeout;
}

export interface AnalyticsRunner {
  run<TResult>(taskType: WorkerTaskType, payload: unknown): Promise<TResult>;
}

/**
 * ONE long-lived worker (never `new Worker()` per HTTP request).
 *  - requestId <-> Map<requestId, {resolve, reject}> correlation
 *  - per-request timeout
 *  - "error" / "exit": reject every pending promise, then respawn a fresh worker
 */
export class WorkerManager implements AnalyticsRunner {
  private worker: Worker | null = null;
  private readonly pending = new Map<number, PendingRequest>();
  private nextRequestId = 1;
  private isShuttingDown = false;

  constructor(
    private readonly createWorker: () => Worker,
    private readonly requestTimeoutMs: number = DEFAULT_WORKER_TIMEOUT_MS,
  ) {}

  /** Call once at boot (server.ts). */
  public start(): void {
    this.isShuttingDown = false;
    this.ensureWorker();
  }

  public run<TResult>(taskType: WorkerTaskType, payload: unknown): Promise<TResult> {
    const worker = this.ensureWorker();
    if (!worker) {
      return Promise.reject(
        new InternalServerError("Analytics worker is not available", "WORKER_UNAVAILABLE"),
      );
    }

    const requestId = this.nextRequestId++;

    return new Promise<TResult>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.handleTimeout(worker, requestId);
      }, this.requestTimeoutMs);

      this.pending.set(requestId, {
        resolve: (value) => resolve(value as TResult),
        reject,
        timer,
      });

      const message: WorkerRequest = { requestId, taskType, payload };
      try {
        worker.postMessage(message);
      } catch (err: unknown) {
        this.rejectOne(
          requestId,
          new InternalServerError(
            err instanceof Error ? err.message : "Failed to post message to worker",
            "WORKER_POST_FAILED",
          ),
        );
      }
    });
  }

  /** Call from graceful shutdown (server.ts). Does NOT respawn. */
  public async terminate(): Promise<void> {
    this.isShuttingDown = true;
    const worker = this.worker;
    this.worker = null;
    this.rejectAll(new InternalServerError("Worker is shutting down", "WORKER_SHUTDOWN"));
    if (worker) {
      await worker.terminate();
    }
  }

  // ---------------------------------------------------------------- internals

  private ensureWorker(): Worker | null {
    if (this.worker) {
      return this.worker;
    }
    if (this.isShuttingDown) {
      return null;
    }
    try {
      this.worker = this.spawn();
    } catch (err: unknown) {
      console.error("[Worker] Failed to spawn worker:", err);
      this.worker = null;
    }
    return this.worker;
  }

  private spawn(): Worker {
    const worker = this.createWorker();

    worker.on("message", (raw: unknown) => {
      this.handleMessage(worker, raw);
    });
    worker.on("error", (err: Error) => {
      console.error("[Worker] error:", err);
      this.handleFailure(
        worker,
        new InternalServerError(`Analytics worker crashed: ${err.message}`, "WORKER_CRASHED"),
      );
    });
    worker.on("exit", (code: number) => {
      this.handleFailure(
        worker,
        new InternalServerError(`Analytics worker exited with code ${code}`, "WORKER_EXITED"),
      );
    });

    return worker;
  }

  private handleMessage(worker: Worker, raw: unknown): void {
    if (worker !== this.worker || !isWorkerResponse(raw)) {
      return;
    }
    const entry = this.pending.get(raw.requestId);
    if (!entry) {
      return; // late answer for a request that already timed out
    }
    clearTimeout(entry.timer);
    this.pending.delete(raw.requestId);

    if (raw.ok) {
      entry.resolve(raw.result);
    } else {
      entry.reject(new InternalServerError(raw.error, "WORKER_TASK_FAILED"));
    }
  }

  /** "error" and "exit" both land here. Idempotent: the 2nd call sees a stale worker. */
  private handleFailure(worker: Worker, error: Error): void {
    if (worker !== this.worker) {
      return;
    }
    this.worker = null;
    this.rejectAll(error);
    if (!this.isShuttingDown) {
      this.ensureWorker();
    }
  }

  private handleTimeout(worker: Worker, requestId: number): void {
    if (!this.pending.has(requestId)) {
      return;
    }
    this.rejectOne(
      requestId,
      new InternalServerError("Analytics task timed out", "WORKER_TIMEOUT"),
    );
    // The worker may be stuck in a loop: recycle it so later requests don't hang.
    this.handleFailure(
      worker,
      new InternalServerError("Analytics worker restarted after a timeout", "WORKER_RESTARTED"),
    );
    void worker.terminate().catch(() => undefined);
  }

  private rejectOne(requestId: number, error: Error): void {
    const entry = this.pending.get(requestId);
    if (!entry) {
      return;
    }
    clearTimeout(entry.timer);
    this.pending.delete(requestId);
    entry.reject(error);
  }

  private rejectAll(error: Error): void {
    for (const requestId of [...this.pending.keys()]) {
      this.rejectOne(requestId, error);
    }
  }
}