import { Injectable, inject, signal } from '@angular/core';
import { APP_CONFIG } from '../config/app-config';

/** Usuario actual de la aplicación. */
export interface CurrentUser {
  email: string;
  nombres?: string;
  apellidos?: string;
}

/** Clave de localStorage donde un proveedor de sesión (p. ej. un SSO) puede publicar el usuario. */
export const USER_STORAGE_KEY = 'userLogged';

/**
 * Proveedor del usuario actual (única fuente de identidad de la aplicación).
 *
 * La aplicación NO implementa autenticación. El email se resuelve, en este orden:
 *  1. Un usuario fijado con `setUser()`.
 *  2. localStorage, clave `userLogged` (JSON con al menos `email`).
 *  3. `environment.currentUserEmail`.
 *
 * PUNTO DE INTEGRACIÓN SSO: tras autenticar, llamar a `setUser({ email, ... })` (o escribir la
 * clave `userLogged`) y el resto de la aplicación (permisos, filtros de seguridad) lo usará.
 */
@Injectable({ providedIn: 'root' })
export class CurrentUserService {
  private readonly config = inject(APP_CONFIG);
  private readonly explicitUser = signal<CurrentUser | null>(null);

  /** Usuario actual o `null` si no hay email disponible (se evalúa en cada lectura). */
  get user(): CurrentUser | null {
    return this.explicitUser() ?? this.resolveFallback();
  }

  setUser(user: CurrentUser | null): void {
    this.explicitUser.set(user);
  }

  /** Email del usuario actual, o cadena vacía si no hay sesión. */
  get email(): string {
    return this.user?.email ?? '';
  }

  private resolveFallback(): CurrentUser | null {
    const stored = this.readStoredUser();
    if (stored?.email) return stored;
    const email = this.config.currentUserEmail?.trim();
    return email ? { email } : null;
  }

  private readStoredUser(): CurrentUser | null {
    try {
      const raw = localStorage.getItem(USER_STORAGE_KEY);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed === 'object' &&
        typeof (parsed as CurrentUser).email === 'string'
      ) {
        return parsed as CurrentUser;
      }
      return null;
    } catch {
      return null;
    }
  }
}
