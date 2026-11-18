export interface PaginatedMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface SuccessResponse<T = unknown> {
  success: boolean;
  data: T;
}

export interface SuccessPaginatedResponse<
  T = unknown,
> extends SuccessResponse<T> {
  meta: PaginatedMeta;
}
