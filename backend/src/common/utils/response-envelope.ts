import type { Response } from "express";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface SuccessEnvelope<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export function sendSuccess<T>(
  res: Response,
  statusCode: number,
  data: T,
  meta?: PaginationMeta,
): Response {
  const payload: SuccessEnvelope<T> =
    meta === undefined ? { success: true, data } : { success: true, data, meta };
  return res.status(statusCode).json(payload);
}
