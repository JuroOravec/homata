export type OperationResponse<T> =
  | { data: T; status: number; error: null }
  | { data: null; status: number; error: string };
