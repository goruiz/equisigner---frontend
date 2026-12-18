import { toApiError } from '../../../core/api/api-error';

export const GUID_PATRON = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const OTP_PATRON = /^\d{4,8}$/;
export const MOTIVO_MAXIMO = 300;

export const esGuidValido = (valor: string | null | undefined): valor is string =>
  !!valor && GUID_PATRON.test(valor);

export const esOtpValido = (valor: string): boolean => OTP_PATRON.test(valor);

/** Deja solo dígitos y recorta a 8 (longitud máxima aceptada por el backend). */
export const normalizarOtp = (valor: string): string => valor.replace(/\D/g, '').slice(0, 8);

export type AccionFirma = 'cargar' | 'documento' | 'firmar' | 'rechazar';

export type TipoErrorFirma = 'no-encontrada' | 'en-curso' | 'negocio' | 'red' | 'servidor';

export interface ErrorFirma {
  tipo: TipoErrorFirma;
  mensaje: string;
  /** Tiene sentido ofrecer "Reintentar" con los mismos datos. */
  reintentable: boolean;
}

const VERBO: Record<AccionFirma, string> = {
  cargar: 'cargar la solicitud',
  documento: 'cargar el documento',
  firmar: 'firmar el documento',
  rechazar: 'rechazar la solicitud',
};

/**
 * Traduce un error HTTP a un mensaje claro para el firmante.
 * 400 usa el mensaje del backend (reglas de negocio: vencida, ya firmada, OTP...), 404 enlace inexistente,
 * 503 firma en curso (reintentable), 0 sin conexión, resto error del servidor (sin detalles internos).
 */
export function describirErrorFirma(error: unknown, accion: AccionFirma): ErrorFirma {
  const e = toApiError(error);
  if (e.status === 404) {
    return {
      tipo: 'no-encontrada',
      mensaje: 'No encontramos la solicitud. Verifique que el enlace esté completo.',
      reintentable: false,
    };
  }
  if (e.status === 503) {
    return {
      tipo: 'en-curso',
      mensaje:
        'Hay un proceso de firma en curso para esta solicitud. Espere unos segundos e intente nuevamente.',
      reintentable: true,
    };
  }
  if (e.status === 400) {
    return {
      tipo: 'negocio',
      mensaje: e.serverMessage ?? `No fue posible ${VERBO[accion]}. Revise los datos e intente de nuevo.`,
      reintentable: false,
    };
  }
  if (e.status === 0) {
    return {
      tipo: 'red',
      mensaje: 'No hay conexión con el servidor. Revise su conexión a internet e intente de nuevo.',
      reintentable: true,
    };
  }
  return {
    tipo: 'servidor',
    mensaje: `Ocurrió un problema al ${VERBO[accion]}. Intente de nuevo en unos minutos.`,
    reintentable: true,
  };
}

/** Fecha y hora legibles en español (la fecha del backend es hora de Ecuador sin zona; se muestra tal cual). */
export function formatearFecha(iso: string | undefined | null): string {
  if (!iso) return '';
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '';
  // Quita el punto final de "p. m." para poder cerrar la frase con el suyo.
  return new Intl.DateTimeFormat('es-EC', { dateStyle: 'long', timeStyle: 'short' }).format(fecha).replace(/\.$/, '');
}

/** Texto de vigencia restante ("Vence hoy", "Vence en 3 días"...). Cadena vacía si ya venció o la fecha es inválida. */
export function vigenciaRestante(iso: string, ahora: Date = new Date()): string {
  const fin = new Date(iso).getTime();
  if (Number.isNaN(fin) || fin <= ahora.getTime()) return '';
  const horas = (fin - ahora.getTime()) / 3_600_000;
  if (horas < 24) return horas < 1 ? 'Vence en menos de una hora' : 'Vence hoy';
  const dias = Math.floor(horas / 24);
  return dias === 1 ? 'Vence mañana' : `Vence en ${dias} días`;
}
