import { ApiResponse, Catalogo, PagedResponse } from '../../../shared/models/api.models';
import { SecurityFilters } from '../../../core/permissions/permissions.models';

/** Detalle de una solicitud (firmante) dentro de una solicitud. */
export interface SolicitudDetalle {
  id: string;
  orden: number;
  email: string;
  estado: Catalogo;
}

/** Solicitud tal como la devuelve `Solicitud/GetByFilters`. */
export interface Solicitud {
  id: string;
  codigo: string;
  identificacion: string;
  celular: string;
  email: string;
  usuario: string;
  fechaIngreso: string;
  fechaVigencia: string;
  ingresoGestorDocumental: number;
  signUuid: string;
  docId: string;
  urlFirma: string;
  motivoRechazo: string;
  solicitudValida: number;
  estado: Catalogo;
  entidad: Catalogo;
  tipo: Catalogo | null;
  detalles: SolicitudDetalle[];
}

/** Fila de resultado: `solicitudId` es el GUID usado para descargar el documento. */
export interface SolicitudItem {
  solicitudId: string;
  solicitud: Solicitud;
}

export type PagedResultSolicitud = PagedResponse<SolicitudItem>;

/** Filtros elegidos por el usuario en la caja de filtros (se omiten los vacíos). */
export interface SolicitudFiltros {
  identificacion?: string;
  solicitudId?: string;
  estadoId?: number;
  entidadId?: number;
  tipoId?: number;
  /** ISO 8601 (`Date.toISOString()`). */
  fechaInicio?: string;
  /** ISO 8601 (`Date.toISOString()`). */
  fechaFin?: string;
}

/** Cuerpo de `Solicitud/GetByFilters`: paginación + filtros de usuario + filtros de seguridad. */
export type SolicitudQuery = { page: number; pageSize: number } & SolicitudFiltros &
  SecurityFilters;

/** Información básica de una solicitud: `Solicitud/Buscar/Unico/Guid`. */
export interface SolicitudBasica {
  solicitudId: string;
  solicitud: {
    id: string;
    estado: Catalogo;
    entidad: Catalogo;
    email: string;
    celular: string;
    fechaIngreso: string;
    urlFirma: string;
    parametros: Record<string, string>;
  };
}

export type SolicitudBasicaResponse = ApiResponse<SolicitudBasica>;
export type CatalogoResponse = ApiResponse<Catalogo[]>;

/** Parámetros de un evento de notificación asociados a una solicitud (claves en mayúsculas). */
export type ParametrosEvento = Record<string, string>;
