import { Environment } from './environment.model';

/** Entorno por defecto (ejecución local y pruebas unitarias). */
export const environment: Environment = {
  production: false,
  name: 'local',
  // Perfil `https` de launchSettings.json del backend (equisigner - Backend).
  apiBaseUrl: 'https://localhost:7164/Gestion',
  apiNativaBaseUrl: 'https://localhost:7164/api/equisigner',
  currentUserEmail: 'admin@equisigner.example',
};
