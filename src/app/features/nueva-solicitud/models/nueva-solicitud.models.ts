/** Cuerpo de `POST /api/equisigner/solicitud` (contrato heredado; `archivo` son PDF en Base64). */
export interface CrearSolicitudPeticion {
  entidad: number;
  identificacion: string;
  email: string;
  celular: string;
  codigo?: string;
  envioLink: 0 | 1;
  emailNotificantes?: string;
  archivo: string[];
}

/** Solicitud creada (subconjunto de la respuesta que usa la pantalla). */
export interface SolicitudCreada {
  id: string;
  urlFirma: string | null;
  email: string | null;
  fechaVigencia: string;
}

/** Sobre de respuesta: HTTP 200 con `codigo` 200 (éxito) o 500 (regla de negocio/validación). */
export interface CrearSolicitudRespuesta {
  codigo: number;
  mensaje: string | null;
  datos: SolicitudCreada | null;
}

export const MAX_ARCHIVOS = 10;
export const MAX_BYTES_ARCHIVO = 20 * 1024 * 1024;
