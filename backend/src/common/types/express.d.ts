import type { Role } from "../../modules/auth/auth.model";

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: Role;
  tokenVersion: number;
}

interface paginatedData {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface successPaginatedResponse {
  success: boolean;
  data: Object;
  meta: paginatedData;
}

export interface successResponse extends Omit<
  successPaginatedResponse,
  "meta"
> {}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser | undefined;
    }
  }
}

export {};
