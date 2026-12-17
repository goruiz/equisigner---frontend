import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../../../core/api/api-client';
import { ApiResponse } from '../../../shared/models/api.models';
import {
  PermisosVisualizacionResponse,
  UsuarioEntidadActualizar,
  UsuarioEntidadCrear,
  UsuarioEntidadFiltros,
  UsuarioEntidadPagedResponse,
  UsuarioEntidadResponse,
} from '../models/usuario-entidad.models';

/** Acceso a la API de usuarios con permiso de visualización. */
@Injectable({ providedIn: 'root' })
export class UsuariosEntidadService {
  private readonly api = inject(ApiClient);

  getByFilters(
    page: number,
    pageSize: number,
    filtros: UsuarioEntidadFiltros = {},
  ): Observable<UsuarioEntidadPagedResponse> {
    return this.api.post<UsuarioEntidadPagedResponse>('UsuarioEntidad/GetByFilters', {
      page,
      pageSize,
      ...filtros,
    });
  }

  getById(id: number): Observable<UsuarioEntidadResponse> {
    return this.api.get<UsuarioEntidadResponse>('UsuarioEntidad/GetById', { id });
  }

  crear(dto: UsuarioEntidadCrear): Observable<ApiResponse<unknown>> {
    return this.api.post<ApiResponse<unknown>>('UsuarioEntidad/Crear', dto);
  }

  actualizar(dto: UsuarioEntidadActualizar): Observable<ApiResponse<unknown>> {
    return this.api.put<ApiResponse<unknown>>('UsuarioEntidad/Actualizar', dto);
  }

  eliminar(id: number): Observable<ApiResponse<unknown>> {
    return this.api.delete<ApiResponse<unknown>>('UsuarioEntidad/Eliminar', { id });
  }

  getPermisosVisualizacion(): Observable<PermisosVisualizacionResponse> {
    return this.api.get<PermisosVisualizacionResponse>('UsuarioEntidad/PermisosVisualizacion');
  }
}
