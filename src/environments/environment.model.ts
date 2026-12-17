/** Contrato de configuración de entorno. Todas las variantes de `environment*.ts` lo implementan. */
export interface Environment {
  /** Indica si es un build de producción. */
  readonly production: boolean;
  /** Nombre del entorno (solo informativo). */
  readonly name: 'local' | 'development' | 'qa' | 'production';
  /**
   * URL base de la API de Equisigner, incluyendo el prefijo `/Gestion` y SIN barra final.
   * Ej.: `https://api.equisigner.example/Gestion`.
   */
  readonly apiBaseUrl: string;
  /**
   * Email del usuario actual mientras no exista autenticación (SSO).
   * Punto de integración: ver `CurrentUserService`.
   */
  readonly currentUserEmail: string;
}
