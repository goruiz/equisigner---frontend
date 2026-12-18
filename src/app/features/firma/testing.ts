import { FirmaSolicitud } from './models/firma.models';

export const GUID = '3f2b8c1e-5d4a-4f6b-9a7c-1e2d3c4b5a69';
export const DOC_ID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

/** Solicitud pendiente de ejemplo para las pruebas de la página de firma. */
export function solicitudDePrueba(cambios: Partial<FirmaSolicitud> = {}): FirmaSolicitud {
  return {
    id: GUID,
    estado: 'Pendiente',
    entidad: 'Contrato de prueba',
    nombreFirmante: 'Ana Pérez',
    identificacionEnmascarada: '*******678',
    emailEnmascarado: 'a***@ejemplo.test',
    fechaVigencia: '2099-01-15T10:00:00',
    requiereOtp: false,
    puedeFirmar: true,
    documentos: [{ id: DOC_ID, nombre: 'contrato', extension: 'pdf' }],
    ...cambios,
  };
}
