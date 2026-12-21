import { Environment } from './environment.model';

/** Entorno por defecto (ejecución local y pruebas unitarias). */
export const environment: Environment = {
  production: false,
  name: 'local',
  // Perfil `https` de launchSettings.json del backend (equisigner - Backend).
  apiBaseUrl: 'http://localhost:5264/Gestion',
  apiNativaBaseUrl: 'http://localhost:5264/api/equisigner',
  currentUserEmail: 'admin@equisigner.example',
};
