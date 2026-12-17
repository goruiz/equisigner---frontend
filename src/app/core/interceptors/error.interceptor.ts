import { HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { toApiError } from '../api/api-error';

/**
 * Normaliza todos los errores HTTP a `ApiError` para que los consumidores traten los
 * fallos de forma uniforme (ver `errorDetail`).
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(catchError((error) => throwError(() => toApiError(error))));
