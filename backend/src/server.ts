import type { Server } from "node:http";
import { createApp } from "./app";
import {
  disableEventLoopMonitor,
  enableEventLoopMonitor,
} from "./common/telemetry/event-loop-monitor";
import { connectDatabase, disconnectDatabase } from "./config/database";
import { env } from "./config/env";

const SHUTDOWN_FORCE_TIMEOUT_MS = 10_000;

let httpServer: Server | null = null;
let isShuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  console.info(`[Server] Received ${signal}. Starting graceful shutdown...`);

  const forceExitTimer = setTimeout(() => {
    console.error("[Server] Graceful shutdown timed out. Forcing exit.");
    process.exit(1);
  }, SHUTDOWN_FORCE_TIMEOUT_MS);
  forceExitTimer.unref();

  try {
    if (httpServer) {
      await new Promise<void>((resolve, reject) => {
        httpServer?.close((err) => {
          if (err) {
            reject(err);
            return;
          }
          resolve();
        });
      });
    }

    disableEventLoopMonitor();
    await disconnectDatabase();
    clearTimeout(forceExitTimer);
    console.info("[Server] Graceful shutdown complete.");
    process.exit(0);
  } catch (err: unknown) {
    console.error("[Server] Error during graceful shutdown:", err);
    process.exit(1);
  }
}

async function bootstrap(): Promise<void> {
  enableEventLoopMonitor();

  // if (env.ADMIN_BOOTSTRAP_EMAIL && env.ADMIN_BOOTSTRAP_PASSWORD) {
  //   await authService.bootstrapAdmin(
  //     env.ADMIN_BOOTSTRAP_EMAIL,
  //     env.ADMIN_BOOTSTRAP_PASSWORD,
  //   );
  //   console.info(
  //     `[Auth] Admin bootstrap verified for ${env.ADMIN_BOOTSTRAP_EMAIL}.`,
  //   );
  // }

  const app = createApp();
  httpServer = app.listen(env.PORT, () => {
    console.info(`[Server] Listening on port ${env.PORT} (${env.NODE_ENV})`);

    connectDatabase(env.MONGO_URI)
      .then(() => {
        console.info("[Database] Connected to MongoDB.");
      })
      .catch((err: unknown) => {
        console.error("[Database] Failed to connect:", err);
        void shutdown("DATABASE_CONNECTION_FAILURE");
      });
  });

  process.on("SIGINT", () => {
    void shutdown("SIGINT");
  });
  process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
  });
}

void bootstrap().catch((err: unknown) => {
  console.error("[Server] Failed to start:", err);
  disableEventLoopMonitor();
  process.exit(1);
});
