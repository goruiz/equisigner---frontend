import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';

type QueryParams = Record<string, string | number | boolean>;

/**
 * Cliente HTTP centralizado: antepone la URL base de la API (`APP_CONFIG.apiBaseUrl`)
 * a cada ruta relativa. Es el único lugar que conoce la URL base.
 */
@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(APP_CONFIG).apiBaseUrl.replace(/\/+$/, '');

  get<T>(path: string, params?: QueryParams): Observable<T> {
    return this.http.get<T>(this.url(path), { params: this.toParams(params) });
  }

  post<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<T>(this.url(path), body);
  }

  put<T>(path: string, body: unknown): Observable<T> {
    return this.http.put<T>(this.url(path), body);
  }

  delete<T>(path: string, params?: QueryParams): Observable<T> {
    return this.http.delete<T>(this.url(path), { params: this.toParams(params) });
  }

  /** DELETE con cuerpo JSON (usado por `Grupo/QuitarEntidad` y `Grupo/QuitarUsuario`). */
  deleteWithBody<T>(path: string, body: unknown): Observable<T> {
    return this.http.request<T>('delete', this.url(path), { body });
  }

  private url(path: string): string {
    return `${this.baseUrl}/${path.replace(/^\/+/, '')}`;
  }

  private toParams(params?: QueryParams): HttpParams | undefined {
    if (!params) return undefined;
    let httpParams = new HttpParams();
    for (const [key, value] of Object.entries(params)) {
      httpParams = httpParams.set(key, String(value));
    }
    return httpParams;
  }
}

/**
 * Cliente HTTP de la API nativa (`APP_CONFIG.apiNativaBaseUrl`, p. ej. `/api/equisigner`), distinta del prefijo
 * `/Gestion` que usa `ApiClient`. Lo usa la página pública de firma. Mismo contrato que `ApiClient`.
 */
@Injectable({ providedIn: 'root' })
export class NativeApiClient {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(APP_CONFIG).apiNativaBaseUrl.replace(/\/+$/, '');

  get<T>(path: string): Observable<T> {
    return this.http.get<T>(this.url(path));
  }

  /** GET de un binario (p. ej. PDF). */
  getBlob(path: string): Observable<Blob> {
    return this.http.get(this.url(path), { responseType: 'blob' });
  }

  post<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<T>(this.url(path), body);
  }

  private url(path: string): string {
    return `${this.baseUrl}/${path.replace(/^\/+/, '')}`;
  }
}
