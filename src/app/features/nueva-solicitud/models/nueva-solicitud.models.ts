/** Cuerpo de `POST /api/equisigner/solicitud` (`entidadId` es un Guid; `archivo` son PDF en Base64). */
export interface CrearSolicitudPeticion {
  entidadId: string;
  identificacion: string;
  email: string;
  celular: string;
  codigo?: string;
  envioLink: 0 | 1;
  emailNotificantes?: string;
  archivo: string[];
}

/**
 * Solicitud creada: respuesta directa (HTTP 201) del endpoint. Los errores de validación o de negocio llegan
 * como HTTP 400/404 con `{ mensaje, errores? }`.
 */
export interface SolicitudCreada {
  id: string;
  urlFirma: string | null;
  email: string | null;
  fechaVigencia: string;
}

export const MAX_ARCHIVOS = 10;
export const MAX_BYTES_ARCHIVO = 20 * 1024 * 1024;
