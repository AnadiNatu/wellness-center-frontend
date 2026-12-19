import { HttpErrorResponse, HttpParams } from "@angular/common/http";


export type Uuid = string;
export type IsoDate = string;      // yyyy-MM-dd
export type IsoTime = string;      // HH:mm or HH:mm:ss (show with .slice(0, 5))
export type IsoDateTime = string;  // 2026-11-25T10:15:30

export interface ApiError {
  timestamp: IsoDateTime;
  status: number;
  error: string;
  message: string;
  path: string;
  traceId: string | null;
}

/** Health endpoints: UP or DOWN only. */
export interface StatusResponse {
  status: 'UP' | 'DOWN';
  timestamp?: string;
}

export interface TestResponse {
  message: string;
}

/** Turns any thrown error into a message you can show to the user. */
export function apiErrorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Cannot reach the server. Check your connection.';
    const body = err.error as Partial<ApiError> | null;
    if (body && typeof body.message === 'string') return body.message;
    return `Request failed (${err.status})`;
  }
  return 'Something went wrong';
}

/** Builds query params and skips null, undefined and empty values. */
export function toParams(values: Record<string, string | number | boolean | null | undefined>): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== null && value !== undefined && value !== '') {
      params = params.set(key, String(value));
    }
  }
  return params;
}