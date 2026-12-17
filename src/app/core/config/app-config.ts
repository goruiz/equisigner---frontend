import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';
import { Environment } from '../../../environments/environment.model';

/**
 * Configuración de entorno inyectable. En los builds se reemplaza `environment.ts`
 * (fileReplacements), por lo que el token siempre refleja el entorno activo.
 * En pruebas puede sobrescribirse con `{ provide: APP_CONFIG, useValue: ... }`.
 */
export const APP_CONFIG = new InjectionToken<Environment>('APP_CONFIG', {
  providedIn: 'root',
  factory: () => environment,
});
