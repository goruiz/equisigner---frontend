import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../../../core/api/api-client';
import { ApiResponse } from '../../../shared/models/api.models';
import {
  EntidadDeGrupo,
  EntidadNoAsignada,
  GrupoActualizarRequest,
  GrupoCrearRequest,
  GrupoDetalleResponse,
  GrupoEntidadRequest,
  GrupoFiltros,
  GrupoPagedResponse,
  GrupoUsuarioRequest,
  UsuarioDeGrupo,
  UsuarioNoAsignado,
} from '../models/grupo.models';

/** Acceso a la API de grupos y sus asignaciones de entidades y usuarios. */
@Injectable({ providedIn: 'root' })
export class GruposService {
  private readonly api = inject(ApiClient);

  getByFilters(
    page: number,
    pageSize: number,
    filtros: GrupoFiltros = {},
  ): Observable<GrupoPagedResponse> {
    return this.api.post<GrupoPagedResponse>('Grupo/GetByFilters', { page, pageSize, ...filtros });
  }

  getById(id: number): Observable<GrupoDetalleResponse> {
    return this.api.get<GrupoDetalleResponse>('Grupo/GetById', { id });
  }

  crear(nombreGrupo: string): Observable<ApiResponse<unknown>> {
    const body: GrupoCrearRequest = { nombreGrupo };
    return this.api.post<ApiResponse<unknown>>('Grupo/Crear', body);
  }

  actualizar(dto: GrupoActualizarRequest): Observable<ApiResponse<unknown>> {
    return this.api.put<ApiResponse<unknown>>('Grupo/Actualizar', dto);
  }

  eliminar(id: number): Observable<ApiResponse<unknown>> {
    return this.api.delete<ApiResponse<unknown>>('Grupo/Eliminar', { id });
  }

  agregarEntidad(dto: GrupoEntidadRequest): Observable<ApiResponse<unknown>> {
    return this.api.post<ApiResponse<unknown>>('Grupo/AgregarEntidad', dto);
  }

  quitarEntidad(dto: GrupoEntidadRequest): Observable<ApiResponse<unknown>> {
    return this.api.deleteWithBody<ApiResponse<unknown>>('Grupo/QuitarEntidad', dto);
  }

  agregarUsuario(dto: GrupoUsuarioRequest): Observable<ApiResponse<unknown>> {
    return this.api.post<ApiResponse<unknown>>('Grupo/AgregarUsuario', dto);
  }

  quitarUsuario(dto: GrupoUsuarioRequest): Observable<ApiResponse<unknown>> {
    return this.api.deleteWithBody<ApiResponse<unknown>>('Grupo/QuitarUsuario', dto);
  }

  obtenerEntidadesPorGrupo(grupoId: number): Observable<ApiResponse<EntidadDeGrupo[]>> {
    return this.api.get<ApiResponse<EntidadDeGrupo[]>>('Entidad/BuscarPorGrupo', { grupoId });
  }

  buscarEntidadesNoAsignadas(grupoId: number): Observable<ApiResponse<EntidadNoAsignada[]>> {
    return this.api.get<ApiResponse<EntidadNoAsignada[]>>('Entidad/BuscarNoAsignadasPorGrupo', {
      grupoId,
    });
  }

  obtenerUsuariosPorGrupo(grupoId: number): Observable<ApiResponse<UsuarioDeGrupo[]>> {
    return this.api.get<ApiResponse<UsuarioDeGrupo[]>>('UsuarioEntidad/BuscarPorGrupo', {
      grupoId,
    });
  }

  buscarUsuariosNoAsignados(grupoId: number): Observable<ApiResponse<UsuarioNoAsignado[]>> {
    return this.api.get<ApiResponse<UsuarioNoAsignado[]>>(
      'UsuarioEntidad/BuscarNoAsignadosPorGrupo',
      { grupoId },
    );
  }
}
