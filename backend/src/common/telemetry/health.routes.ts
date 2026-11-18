import { Router, type Request, type Response } from "express";
import { getDatabaseStatus } from "../../config/database";
import { sendSuccess } from "../utils/response-envelope";
import { getEventLoopMetrics } from "./event-loop-monitor";

export const healthRouter = Router();

healthRouter.get("/", (_req: Request, res: Response) => {
  const dbStatus = getDatabaseStatus();
  const status = dbStatus === "connected" ? "ok" : "degraded";

  sendSuccess(res, 200, {
    status,
    uptimeSeconds: Math.floor(process.uptime()),
    dbStatus,
    eventLoop: getEventLoopMetrics(),
  });
});
