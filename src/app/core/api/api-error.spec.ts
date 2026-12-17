import { HttpErrorResponse } from '@angular/common/http';
import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideTestingBase, TEST_API_URL } from '../../../testing/test-providers';
import { ApiClient } from './api-client';
import { ApiError, errorDetail, toApiError } from './api-error';

describe('ApiError', () => {
  const httpError = (body: unknown, status = 400) =>
    new HttpErrorResponse({ status, error: body, url: 'x' });

  it('extrae `message` o `mensaje` del cuerpo', () => {
    expect(toApiError(httpError({ message: 'Fallo A' })).serverMessage).toBe('Fallo A');
    expect(toApiError(httpError({ mensaje: 'Fallo B' })).serverMessage).toBe('Fallo B');
  });

  it('acepta cuerpos de texto cortos y descarta HTML', () => {
    expect(toApiError(httpError('Texto simple')).serverMessage).toBe('Texto simple');
    expect(toApiError(httpError('<html>error</html>')).serverMessage).toBeNull();
  });

  it('errorDetail usa el mensaje del servidor o el de respaldo', () => {
    expect(errorDetail(httpError({ message: 'Del servidor' }), 'Respaldo')).toBe('Del servidor');
    expect(errorDetail(httpError(null, 500), 'Respaldo')).toBe('Respaldo');
    expect(errorDetail(new Error('otro'), 'Respaldo')).toBe('Respaldo');
  });

  it('conserva el estado HTTP y no reenvuelve un ApiError', () => {
    const error = toApiError(httpError(null, 404));
    expect(error.status).toBe(404);
    expect(toApiError(error)).toBe(error);
  });

  describe('interceptor', () => {
    it('convierte los errores HTTP en ApiError', () => {
      TestBed.configureTestingModule({ providers: provideTestingBase() });
      const api = TestBed.inject(ApiClient);
      const http = TestBed.inject(HttpTestingController);
      let captured: unknown;

      api.get('Estado/Buscar').subscribe({ error: (e) => (captured = e) });
      http
        .expectOne(`${TEST_API_URL}/Estado/Buscar`)
        .flush({ message: 'Sin acceso' }, { status: 403, statusText: 'Forbidden' });

      expect(captured).toBeInstanceOf(ApiError);
      expect((captured as ApiError).status).toBe(403);
      expect((captured as ApiError).serverMessage).toBe('Sin acceso');
    });
  });
});
