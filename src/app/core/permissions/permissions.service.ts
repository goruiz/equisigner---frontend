import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { ApiClient } from '../api/api-client';
import { CurrentUserService } from '../user/current-user.service';
import { ApiResponse } from '../../shared/models/api.models';
import { AccessProfile, PERMISO_ADMINISTRADOR, PermisoUsuario } from './permissions.models';

const SIN_ACCESO = { isAdmin: false, securityFilters: {} } as const;

/**
 * Lógica única de permisos de la aplicación. Consulta `UsuarioEntidad/ObtenerPermisosByEmail`
 * con el email del usuario actual y resuelve si es administrador y qué filtros de seguridad
 * deben añadirse a las consultas de los usuarios no administradores.
 */
@Injectable({ providedIn: 'root' })
export class PermissionsService {
  private readonly api = inject(ApiClient);
  private readonly currentUser = inject(CurrentUserService);

  /** Consulta cruda de permisos por email. */
  obtenerPermisoPorEmail(email: string): Observable<ApiResponse<PermisoUsuario | null>> {
    return this.api.get<ApiResponse<PermisoUsuario | null>>(
      'UsuarioEntidad/ObtenerPermisosByEmail',
      { email },
    );
  }

  /** Resuelve el acceso del usuario actual. Nunca falla: los errores se reflejan en `status`. */
  resolveAccess(): Observable<AccessProfile> {
    const email = this.currentUser.email;
    if (!email) {
      return of({ status: 'sin-sesion', ...SIN_ACCESO });
    }

    return this.obtenerPermisoPorEmail(email).pipe(
      map((resp): AccessProfile => {
        if (resp?.codigo !== 200 || !resp.datos) {
          return { status: 'sin-permisos', ...SIN_ACCESO };
        }
        const datos = resp.datos;
        if (datos.permiso?.descripcion === PERMISO_ADMINISTRADOR) {
          return { status: 'autorizado', isAdmin: true, securityFilters: {} };
        }
        return {
          status: 'autorizado',
          isAdmin: false,
          securityFilters: { UsuarioEntidadId: datos.usuarioId, UsuarioEntidadEmail: datos.email },
        };
      }),
      catchError(() => of<AccessProfile>({ status: 'error', ...SIN_ACCESO })),
    );
  }
}
