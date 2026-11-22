import { EventEmitter } from "node:events";
import type { Worker } from "node:worker_threads";
import { WorkerManager } from "./worker-manager";
import type { WorkerRequest } from "./worker-types";

class FakeWorker extends EventEmitter {
  public postMessage = jest.fn();
  public terminate = jest.fn().mockResolvedValue(0);
}

describe("WorkerManager", () => {
  let created: FakeWorker[];
  let manager: WorkerManager;

  const factory = (): Worker => {
    const worker = new FakeWorker();
    created.push(worker);
    return worker as unknown as Worker;
  };

  const lastWorker = (): FakeWorker => {
    const worker = created[created.length - 1];
    if (!worker) throw new Error("no worker created");
    return worker;
  };

  const sentRequest = (worker: FakeWorker, callIndex = 0): WorkerRequest =>
    worker.postMessage.mock.calls[callIndex]?.[0] as WorkerRequest;

  beforeEach(() => {
    created = [];
    manager = new WorkerManager(factory, 1_000);
    jest.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(async () => {
    jest.useRealTimers();
    await manager.terminate();
    jest.restoreAllMocks();
  });

  it("spawns ONE worker on start and reuses it for every request", async () => {
    manager.start();
    const first = manager.run("QUIZ_ANALYTICS", { a: 1 });
    const second = manager.run("QUIZ_ANALYTICS", { a: 2 });

    expect(created).toHaveLength(1);
    const worker = lastWorker();
    worker.emit("message", { requestId: sentRequest(worker, 0).requestId, ok: true, result: "r1" });
    worker.emit("message", { requestId: sentRequest(worker, 1).requestId, ok: true, result: "r2" });

    await expect(first).resolves.toBe("r1");
    await expect(second).resolves.toBe("r2");
  });

  it("correlates responses by requestId even when they arrive out of order", async () => {
    manager.start();
    const first = manager.run("QUIZ_ANALYTICS", {});
    const second = manager.run("QUIZ_ANALYTICS", {});
    const worker = lastWorker();

    worker.emit("message", { requestId: sentRequest(worker, 1).requestId, ok: true, result: "second" });
    worker.emit("message", { requestId: sentRequest(worker, 0).requestId, ok: true, result: "first" });

    await expect(first).resolves.toBe("first");
    await expect(second).resolves.toBe("second");
  });

  it("rejects with WORKER_TASK_FAILED when the worker reports a task error", async () => {
    manager.start();
    const promise = manager.run("QUIZ_ANALYTICS", {});
    const worker = lastWorker();
    worker.emit("message", { requestId: sentRequest(worker).requestId, ok: false, error: "boom" });

    await expect(promise).rejects.toMatchObject({ code: "WORKER_TASK_FAILED", statusCode: 500 });
  });

  it("on worker 'error': rejects ALL pending, respawns, and the next request succeeds", async () => {
    manager.start();
    const p1 = manager.run("QUIZ_ANALYTICS", {});
    const p2 = manager.run("QUIZ_ANALYTICS", {});
    const crashed = lastWorker();

    const a1 = expect(p1).rejects.toMatchObject({ code: "WORKER_CRASHED" });
    const a2 = expect(p2).rejects.toMatchObject({ code: "WORKER_CRASHED" });
    crashed.emit("error", new Error("kaboom"));
    await a1;
    await a2;

    expect(created).toHaveLength(2);
    const replacement = lastWorker();
    expect(replacement).not.toBe(crashed);

    const next = manager.run("QUIZ_ANALYTICS", {});
    replacement.emit("message", { requestId: sentRequest(replacement).requestId, ok: true, result: "alive" });
    await expect(next).resolves.toBe("alive");
  });

  it("on worker 'exit' (code 1): rejects pending and respawns", async () => {
    manager.start();
    const promise = manager.run("QUIZ_ANALYTICS", {});
    const assertion = expect(promise).rejects.toMatchObject({ code: "WORKER_EXITED" });
    lastWorker().emit("exit", 1);
    await assertion;

    expect(created).toHaveLength(2);
  });

  it("'error' followed by 'exit' from the same worker respawns only once", async () => {
    manager.start();
    const crashed = lastWorker();
    crashed.emit("error", new Error("x"));
    crashed.emit("exit", 1);

    expect(created).toHaveLength(2);
  });

  it("rejects a request that exceeds the timeout and recycles the worker", async () => {
    jest.useFakeTimers();
    manager.start();
    const stuck = lastWorker();
    const promise = manager.run("QUIZ_ANALYTICS", {});
    const assertion = expect(promise).rejects.toMatchObject({ code: "WORKER_TIMEOUT" });

    jest.advanceTimersByTime(1_001);
    await assertion;

    expect(stuck.terminate).toHaveBeenCalled();
    expect(created).toHaveLength(2);
  });

  it("ignores a late response for a request that already timed out", async () => {
    jest.useFakeTimers();
    manager.start();
    const worker = lastWorker();
    const promise = manager.run("QUIZ_ANALYTICS", {});
    const requestId = sentRequest(worker).requestId;
    const assertion = expect(promise).rejects.toMatchObject({ code: "WORKER_TIMEOUT" });
    jest.advanceTimersByTime(1_001);
    await assertion;

    expect(() => worker.emit("message", { requestId, ok: true, result: "late" })).not.toThrow();
  });

  it("terminate() rejects pending requests and does NOT respawn", async () => {
    manager.start();
    const promise = manager.run("QUIZ_ANALYTICS", {});
    const assertion = expect(promise).rejects.toMatchObject({ code: "WORKER_SHUTDOWN" });
    const worker = lastWorker();

    await manager.terminate();
    await assertion;

    expect(worker.terminate).toHaveBeenCalledTimes(1);
    worker.emit("exit", 1);
    expect(created).toHaveLength(1);
    await expect(manager.run("QUIZ_ANALYTICS", {})).rejects.toMatchObject({
      code: "WORKER_UNAVAILABLE",
    });
  });

  it("rejects when postMessage throws (e.g. payload cannot be cloned)", async () => {
    manager.start();
    lastWorker().postMessage.mockImplementation(() => {
      throw new Error("DataCloneError");
    });

    await expect(manager.run("QUIZ_ANALYTICS", {})).rejects.toMatchObject({
      code: "WORKER_POST_FAILED",
    });
  });
});