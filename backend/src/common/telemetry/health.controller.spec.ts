import type { Request, Response } from "express";
import { getDatabaseStatus } from "../../config/database";
import { getEventLoopMetrics } from "./event-loop-monitor";
import { getHealth } from "./health.controller";

jest.mock("../../config/database", () => ({ getDatabaseStatus: jest.fn() }));
jest.mock("./event-loop-monitor", () => ({ getEventLoopMetrics: jest.fn() }));

const metrics = { meanDelayMs: 1.2, maxDelayMs: 5, p99DelayMs: 3 };

function makeRes(): Response {
  return { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() } as unknown as Response;
}

describe("getHealth", () => {
  beforeEach(() => {
    (getEventLoopMetrics as jest.Mock).mockReturnValue(metrics);
  });

  it("returns 200 { status: ok } with live event-loop metrics when the DB is connected", () => {
    (getDatabaseStatus as jest.Mock).mockReturnValue("connected");
    const res = makeRes();

    getHealth({} as Request, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: {
        status: "ok",
        uptimeSeconds: expect.any(Number),
        dbStatus: "connected",
        eventLoop: metrics,
      },
    });
  });

  it("reports degraded when the DB is not connected", () => {
    (getDatabaseStatus as jest.Mock).mockReturnValue("disconnected");
    const res = makeRes();

    getHealth({} as Request, res);

    const body = (res.json as jest.Mock).mock.calls[0]?.[0] as {
      data: { status: string; dbStatus: string };
    };
    expect(body.data.status).toBe("degraded");
    expect(body.data.dbStatus).toBe("disconnected");
  });
});