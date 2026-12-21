import { Environment } from './environment.model';

export const environment: Environment = {
  production: false,
  name: 'development',
  apiBaseUrl: 'http://localhost:5264/Gestion',
  apiNativaBaseUrl: 'http://localhost:5264/api/equisigner',
  currentUserEmail: 'admin@equisigner.example',
};
