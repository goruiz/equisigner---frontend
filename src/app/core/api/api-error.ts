import { HttpErrorResponse } from '@angular/common/http';

/**
 * Error normalizado de la API. `serverMessage` solo contiene un mensaje cuando el backend
 * lo envió en el cuerpo (`message` o `mensaje`); si no, la UI usa su mensaje de respaldo.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly serverMessage: string | null,
    readonly original?: unknown,
  ) {
    super(serverMessage ?? `Error HTTP ${status}`);
    this.name = 'ApiError';
  }
}

/** Convierte cualquier error HTTP en un `ApiError`. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof HttpErrorResponse) {
    return new ApiError(error.status, extractServerMessage(error.error), error);
  }
  return new ApiError(0, null, error);
}

/** Mensaje a mostrar al usuario: el del servidor si existe, o `fallback`. */
export function errorDetail(error: unknown, fallback: string): string {
  return toApiError(error).serverMessage ?? fallback;
}

function extractServerMessage(body: unknown): string | null {
  if (typeof body === 'string') {
    const text = body.trim();
    return text.length > 0 && text.length <= 300 && !text.startsWith('<') ? text : null;
  }
  if (body && typeof body === 'object') {
    const candidate = body as { message?: unknown; mensaje?: unknown };
    for (const value of [candidate.message, candidate.mensaje]) {
      if (typeof value === 'string' && value.trim().length > 0) return value;
    }
  }
  return null;
}
