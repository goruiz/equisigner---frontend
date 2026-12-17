import { ApiResponse, Catalogo, PagedResponse } from '../../../shared/models/api.models';

/** Grupo de entidades (`Grupo/GetByFilters`). */
export interface Grupo {
  id: number;
  nombreGrupo: string;
  estaActivo: boolean;
}

/** Filtros de `Grupo/GetByFilters` (junto a `page` y `pageSize`). */
export interface GrupoFiltros {
  nombreGrupo?: string;
  estaActivo?: boolean;
}

/** `datos` de `Grupo/GetById`: el grupo viene anidado en `grupo`. */
export interface GrupoDetalle {
  grupo: Grupo;
}

export interface GrupoCrearRequest {
  nombreGrupo: string;
}

export interface GrupoActualizarRequest {
  id: number;
  nombreGrupo: string;
  estaActivo: boolean;
}

export interface GrupoEntidadRequest {
  grupoId: number;
  entidadId: number;
}

export interface GrupoUsuarioRequest {
  grupoId: number;
  /** Id del usuario-entidad (`UsuarioEntidad.id`). */
  entidadUsuarioId: number;
}

/** Entidad asignada a un grupo (`Entidad/BuscarPorGrupo`). Nótese `descripcion` bien escrito. */
export interface EntidadDeGrupo {
  entidadId: number;
  descripcion: string;
  conexionActiva: boolean;
}

/** Entidad disponible para asignar (`Entidad/BuscarNoAsignadasPorGrupo`), con el typo `descipcion`. */
export type EntidadNoAsignada = Catalogo;

/** Usuario asignado a un grupo (`UsuarioEntidad/BuscarPorGrupo`). */
export interface UsuarioDeGrupo {
  usuarioId: number;
  nombres: string;
  apellidos: string;
  email: string;
  conexionActiva: boolean;
}

/** Usuario disponible para asignar (`UsuarioEntidad/BuscarNoAsignadosPorGrupo`). */
export interface UsuarioNoAsignado {
  id: number;
  nombres: string;
  apellidos: string;
  email?: string;
}

export type GrupoPagedResponse = PagedResponse<Grupo>;
export type GrupoDetalleResponse = ApiResponse<GrupoDetalle>;

/** Fila de la tabla de entidades del diálogo. */
export interface GrupoEntidadVM {
  entidadId: number;
  descripcion: string;
  activo: boolean;
  display: string;
}

/** Opción del selector de entidades no asignadas. */
export interface EntidadOpcionVM extends Catalogo {
  descripcion: string;
  display: string;
}

/** Fila de la tabla de usuarios del diálogo. */
export interface GrupoUsuarioVM {
  usuarioId: number;
  nombres: string;
  apellidos: string;
  email: string;
  nombreCompleto: string;
  activo: boolean;
}

/** Opción del selector de usuarios no asignados. */
export interface UsuarioOpcionVM extends UsuarioNoAsignado {
  nombreCompleto: string;
}
