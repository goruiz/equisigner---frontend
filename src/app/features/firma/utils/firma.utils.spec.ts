import { ApiError } from '../../../core/api/api-error';
import {
  describirErrorFirma,
  esGuidValido,
  esOtpValido,
  formatearFecha,
  normalizarOtp,
  vigenciaRestante,
} from './firma.utils';

describe('firma.utils', () => {
  it('esGuidValido acepta GUID y rechaza lo demás', () => {
    expect(esGuidValido('3f2b8c1e-5d4a-4f6b-9a7c-1e2d3c4b5a69')).toBe(true);
    expect(esGuidValido('123')).toBe(false);
    expect(esGuidValido('')).toBe(false);
    expect(esGuidValido(null)).toBe(false);
  });

  it('OTP: 4 a 8 dígitos', () => {
    for (const ok of ['1234', '123456', '12345678']) expect(esOtpValido(ok)).toBe(true);
    for (const mal of ['', '123', '123456789', '12a456', ' 1234']) expect(esOtpValido(mal)).toBe(false);
  });

  it('normalizarOtp deja solo dígitos y recorta a 8', () => {
    expect(normalizarOtp('12-34 ab56')).toBe('123456');
    expect(normalizarOtp('1234567890')).toBe('12345678');
  });

  describe('describirErrorFirma', () => {
    it('404: enlace inexistente, sin reintento', () => {
      expect(describirErrorFirma(new ApiError(404, null), 'cargar')).toMatchObject({ tipo: 'no-encontrada', reintentable: false });
    });
    it('503: firma en curso, reintentable', () => {
      const e = describirErrorFirma(new ApiError(503, 'x'), 'firmar');
      expect(e).toMatchObject({ tipo: 'en-curso', reintentable: true });
      expect(e.mensaje).toContain('en curso');
    });
    it('400: usa el mensaje del backend; sin mensaje, uno genérico según la acción', () => {
      expect(describirErrorFirma(new ApiError(400, 'La solicitud venció.'), 'firmar')).toMatchObject({
        tipo: 'negocio',
        mensaje: 'La solicitud venció.',
        reintentable: false,
      });
      expect(describirErrorFirma(new ApiError(400, null), 'rechazar').mensaje).toContain('rechazar la solicitud');
    });
    it('0: sin conexión, reintentable', () => {
      expect(describirErrorFirma(new ApiError(0, null), 'firmar')).toMatchObject({ tipo: 'red', reintentable: true });
    });
    it('5xx: mensaje genérico sin filtrar el detalle del servidor', () => {
      const e = describirErrorFirma(new ApiError(500, 'Stack interno'), 'firmar');
      expect(e).toMatchObject({ tipo: 'servidor', reintentable: true });
      expect(e.mensaje).not.toContain('Stack');
    });
  });

  it('formatearFecha tolera vacíos y fechas inválidas', () => {
    expect(formatearFecha(undefined)).toBe('');
    expect(formatearFecha('no-fecha')).toBe('');
    expect(formatearFecha('2026-12-17T10:30:00')).toContain('2026');
  });

  it('vigenciaRestante', () => {
    const ahora = new Date('2026-01-01T10:00:00');
    expect(vigenciaRestante('2026-01-01T09:00:00', ahora)).toBe('');
    expect(vigenciaRestante('invalida', ahora)).toBe('');
    expect(vigenciaRestante('2026-01-01T10:30:00', ahora)).toBe('Vence en menos de una hora');
    expect(vigenciaRestante('2026-01-01T20:00:00', ahora)).toBe('Vence hoy');
    expect(vigenciaRestante('2026-01-02T20:00:00', ahora)).toBe('Vence mañana');
    expect(vigenciaRestante('2026-01-06T11:00:00', ahora)).toBe('Vence en 5 días');
  });
});
