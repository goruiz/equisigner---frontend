/** Estado de la solicitud tal como lo informa `GET /api/equisigner/firma-publica/{id}`. */
export type EstadoFirma =
  | 'Pendiente'
  | 'Firmada'
  | 'Rechazada'
  | 'Anulada'
  | 'Vencida'
  | 'NoDisponible';

export interface FirmaDocumento {
  id: string;
  nombre: string;
  extension: string;
}

/** Vista pública (reducida y enmascarada) de la solicitud. Ver `docs/PAGINA_FIRMA.md`. */
export interface FirmaSolicitud {
  id: string;
  estado: EstadoFirma;
  entidad?: string;
  nombreFirmante?: string;
  identificacionEnmascarada: string;
  emailEnmascarado: string;
  /** Fecha local de Ecuador sin zona horaria (ISO), tal como la guarda el backend. */
  fechaVigencia: string;
  fechaResultado?: string;
  motivoRechazo?: string;
  requiereOtp: boolean;
  puedeFirmar: boolean;
  documentos: FirmaDocumento[];
}

/** Cuerpo de `POST firma-publica/{id}/firmar`. */
export interface FirmarPeticion {
  aceptaTerminos: boolean;
  otp?: string;
}

/** Respuesta de firmar o rechazar. */
export interface FirmaResultado {
  estado: EstadoFirma;
  fechaResultado?: string;
  mensaje: string;
}
