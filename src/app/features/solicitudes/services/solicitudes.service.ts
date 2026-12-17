import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../../../core/api/api-client';
import {
  CatalogoResponse,
  PagedResultSolicitud,
  SolicitudBasicaResponse,
  SolicitudFiltros,
  SolicitudQuery,
} from '../models/solicitud.models';
import { SecurityFilters } from '../../../core/permissions/permissions.models';

/** Acceso a la API de solicitudes, catálogos y documentos. */
@Injectable({ providedIn: 'root' })
export class SolicitudesService {
  private readonly api = inject(ApiClient);

  /** `POST Solicitud/GetByFilters` con `{ page, pageSize, ...filtros }`. */
  getPaged(
    page: number,
    pageSize: number,
    filtros: SolicitudFiltros & SecurityFilters = {},
  ): Observable<PagedResultSolicitud> {
    const body: SolicitudQuery = { page, pageSize, ...filtros };
    return this.api.post<PagedResultSolicitud>('Solicitud/GetByFilters', body);
  }

  /** `GET Solicitud/Buscar/Unico/Guid?guid=` */
  getByGuid(guid: string): Observable<SolicitudBasicaResponse> {
    return this.api.get<SolicitudBasicaResponse>('Solicitud/Buscar/Unico/Guid', { guid });
  }

  /** `GET Estado/Buscar` */
  getEstados(): Observable<CatalogoResponse> {
    return this.api.get<CatalogoResponse>('Estado/Buscar');
  }

  /** `GET Entidad/Buscar` */
  getEntidades(): Observable<CatalogoResponse> {
    return this.api.get<CatalogoResponse>('Entidad/Buscar');
  }

  /** `GET Documento/Descargar?guid=` → arreglo de PDFs en base64 (sin envoltura). */
  descargarDocumento(guid: string): Observable<string[]> {
    return this.api.get<string[]>('Documento/Descargar', { guid });
  }
}
