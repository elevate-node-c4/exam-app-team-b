import type { NextFunction, Request, Response } from "express";
import {
  ForbiddenError,
  UnauthorizedError,
} from "../../common/errors/app-error";
import { requireRole } from "../../common/middlewares/require-role";

function makeReq(user?: Request["user"]): Request {
  return (user ? { user } : {}) as Request;
}

describe("requireRole middleware", () => {
  const res = {} as Response;

  it("calls next with 401 UnauthorizedError when req.user is missing", () => {
    const next = jest.fn() as jest.MockedFunction<NextFunction>;
    const middleware = requireRole("admin");

    middleware(makeReq(), res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0]?.[0];
    expect(err).toBeInstanceOf(UnauthorizedError);
  });

  it("calls next with 403 ForbiddenError when user role is not allowed", () => {
    const next = jest.fn() as jest.MockedFunction<NextFunction>;
    const middleware = requireRole("admin");

    middleware(
      makeReq({
        id: "665f1c2e8b1e4a0012345678",
        email: "student@example.com",
        role: "student",
        tokenVersion: 0,
      }),
      res,
      next,
    );

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0]?.[0];
    expect(err).toBeInstanceOf(ForbiddenError);
  });

  it("calls next() with no error when user role matches", () => {
    const next = jest.fn() as jest.MockedFunction<NextFunction>;
    const middleware = requireRole("admin");

    middleware(
      makeReq({
        id: "665f1c2e8b1e4a0012345678",
        email: "admin@example.com",
        role: "admin",
        tokenVersion: 0,
      }),
      res,
      next,
    );

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith();
  });

  it("allows any role listed in allowedRoles", () => {
    const next = jest.fn() as jest.MockedFunction<NextFunction>;
    const middleware = requireRole("student", "admin");

    middleware(
      makeReq({
        id: "665f1c2e8b1e4a0012345678",
        email: "student@example.com",
        role: "student",
        tokenVersion: 0,
      }),
      res,
      next,
    );

    expect(next).toHaveBeenCalledWith();
  });
});
