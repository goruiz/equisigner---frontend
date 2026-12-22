import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { EnvironmentProviders, Provider } from '@angular/core';
import { ConfirmationService, MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';
import { DialogService } from 'primeng/dynamicdialog';
import { APP_CONFIG } from '../app/core/config/app-config';
import { errorInterceptor } from '../app/core/interceptors/error.interceptor';
import { Environment } from '../environments/environment.model';

export const TEST_API_URL = 'https://api.test.example/Gestion';
export const TEST_NATIVA_API_URL = 'https://api.test.example/api/equisigner';

export const TEST_ENV: Environment = {
  production: false,
  name: 'local',
  apiBaseUrl: TEST_API_URL,
  apiNativaBaseUrl: TEST_NATIVA_API_URL,
  currentUserEmail: 'admin@test.example',
};

/** Proveedores comunes de las pruebas: HTTP simulado, PrimeNG sin tema, entorno de prueba. */
export function provideTestingBase(
  env: Partial<Environment> = {},
): Array<Provider | EnvironmentProviders> {
  return [
    provideHttpClient(withInterceptors([errorInterceptor])),
    provideHttpClientTesting(),
    providePrimeNG({ theme: 'none' }),
    MessageService,
    ConfirmationService,
    DialogService,
    { provide: APP_CONFIG, useValue: { ...TEST_ENV, ...env } },
  ];
}

/** Respuesta con la envoltura estándar de la API. */
export function envelope<T>(datos: T, codigo = 200, mensaje = 'OK') {
  return { datos, codigo, mensaje };
}

/**
 * Instala un localStorage en memoria (algunos entornos de Node + jsdom no exponen uno funcional).
 * Debe llamarse en `beforeEach`; `vi.unstubAllGlobals()` lo retira.
 */
export function stubMemoryLocalStorage(): Storage {
  const data = new Map<string, string>();
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, String(value)),
    removeItem: (key: string) => void data.delete(key),
    clear: () => data.clear(),
    key: (index: number) => [...data.keys()][index] ?? null,
    get length() {
      return data.size;
    },
  } as Storage;
  vi.stubGlobal('localStorage', storage);
  return storage;
}
