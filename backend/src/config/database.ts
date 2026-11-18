import mongoose from "mongoose";

export type DatabaseStatus =
  | "connected"
  | "connecting"
  | "disconnected"
  | "disconnecting";

const READY_STATE_STATUS_MAP: Record<number, DatabaseStatus> = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

export async function connectDatabase(uri: string): Promise<void> {
  await mongoose.connect(uri);
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 0) {
    return;
  }
  await mongoose.disconnect();
}

export function getDatabaseStatus(): DatabaseStatus {
  return READY_STATE_STATUS_MAP[mongoose.connection.readyState] ?? "disconnected";
}
