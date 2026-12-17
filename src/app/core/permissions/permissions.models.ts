/** Respuesta `datos` de `UsuarioEntidad/ObtenerPermisosByEmail`. */
export interface PermisoUsuario {
  usuarioId: number;
  email: string;
  permiso?: { id?: number; descripcion: string } | null;
}

/** Descripción de permiso que otorga acceso de administración. */
export const PERMISO_ADMINISTRADOR = 'Administrador';

/** Filtros adicionales (claves PascalCase del contrato) que se aplican a usuarios no administradores. */
export interface SecurityFilters {
  UsuarioEntidadId?: number;
  UsuarioEntidadEmail?: string;
}

/**
 * Resultado de resolver el acceso del usuario actual:
 *  - `sin-sesion`: no hay email de usuario disponible.
 *  - `sin-permisos`: la API respondió sin permisos asignados (codigo != 200 o sin datos).
 *  - `error`: falló la consulta de permisos.
 *  - `autorizado`: el usuario tiene permiso (administrador o de visualización).
 */
export type AccessStatus = 'sin-sesion' | 'sin-permisos' | 'error' | 'autorizado';

export interface AccessProfile {
  status: AccessStatus;
  /** `true` solo si el permiso es "Administrador". */
  isAdmin: boolean;
  /** Vacío para administradores; `UsuarioEntidadId/Email` para el resto. */
  securityFilters: SecurityFilters;
}
