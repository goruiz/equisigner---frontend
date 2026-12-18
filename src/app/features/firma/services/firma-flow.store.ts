import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiError } from '../../../core/api/api-error';
import { EstadoFirma, FirmaSolicitud } from '../models/firma.models';
import {
  ErrorFirma,
  MOTIVO_MAXIMO,
  describirErrorFirma,
  esGuidValido,
  esOtpValido,
} from '../utils/firma.utils';
import { FirmaService } from './firma.service';

/** Lo que muestra la página: una carga, un fallo de carga o el estado de la solicitud. */
export type VistaFirma = 'cargando' | 'no-encontrada' | 'error-carga' | EstadoFirma;

/**
 * Estado y acciones de la página de firma (un store por página: se provee en el componente).
 * Garantiza: un solo envío a la vez (doble clic/toque ignorado), respuestas de cargas antiguas descartadas
 * y resincronización con el servidor cuando una acción falla por una regla de negocio (p. ej. ya firmada).
 */
@Injectable()
export class FirmaFlowStore {
  private readonly service = inject(FirmaService);
  private cargaActual = 0;

  readonly guid = signal<string | null>(null);
  readonly cargando = signal(true);
  readonly solicitud = signal<FirmaSolicitud | null>(null);
  readonly errorCarga = signal<ErrorFirma | null>(null);

  /** El firmante confirmó que revisó el documento. */
  readonly revisado = signal(false);
  readonly otp = signal('');
  readonly enviando = signal<'firmar' | 'rechazar' | null>(null);
  readonly errorAccion = signal<ErrorFirma | null>(null);
  /** Verdadero si la firma/rechazo se completó en esta sesión (para el mensaje de confirmación). */
  readonly completadoAhora = signal(false);

  readonly vista = computed<VistaFirma>(() => {
    if (this.cargando()) return 'cargando';
    const solicitud = this.solicitud();
    if (solicitud) return solicitud.estado;
    return this.errorCarga()?.tipo === 'no-encontrada' ? 'no-encontrada' : 'error-carga';
  });

  readonly requiereOtp = computed(() => this.solicitud()?.requiereOtp ?? false);
  readonly otpValido = computed(() => !this.requiereOtp() || esOtpValido(this.otp()));

  readonly puedeFirmar = computed(
    () =>
      this.vista() === 'Pendiente' &&
      !!this.solicitud()?.puedeFirmar &&
      this.revisado() &&
      this.otpValido() &&
      this.enviando() === null,
  );

  /** Carga (o recarga) la solicitud del enlace. */
  cargar(guid: string | null, opciones: { silencioso?: boolean } = {}): void {
    const token = ++this.cargaActual;
    this.guid.set(guid);

    if (!esGuidValido(guid)) {
      this.solicitud.set(null);
      this.errorCarga.set(describirErrorFirma(new ApiError(404, null), 'cargar'));
      this.cargando.set(false);
      return;
    }

    if (!opciones.silencioso) {
      this.cargando.set(true);
      this.errorCarga.set(null);
    }

    this.service.obtener(guid).subscribe({
      next: (solicitud) => {
        if (token !== this.cargaActual) return;
        this.solicitud.set(solicitud);
        this.errorCarga.set(null);
        this.cargando.set(false);
      },
      error: (error: unknown) => {
        if (token !== this.cargaActual || opciones.silencioso) return;
        this.solicitud.set(null);
        this.errorCarga.set(describirErrorFirma(error, 'cargar'));
        this.cargando.set(false);
      },
    });
  }

  reintentarCarga(): void {
    this.cargar(this.guid());
  }

  /** Firma. Ignora la llamada si ya hay un envío en curso o faltan requisitos (checkbox / OTP). */
  firmar(): void {
    const guid = this.guid();
    if (!guid || !this.puedeFirmar()) return;

    this.enviando.set('firmar');
    this.errorAccion.set(null);
    this.service
      .firmar(guid, { aceptaTerminos: true, otp: this.requiereOtp() ? this.otp() : undefined })
      .subscribe({
        next: (resultado) => {
          this.enviando.set(null);
          this.completadoAhora.set(true);
          // Muestra el resultado de inmediato y completa con los documentos firmados del servidor.
          this.solicitud.update((s) =>
            s
              ? {
                  ...s,
                  estado: 'Firmada',
                  puedeFirmar: false,
                  fechaResultado: resultado.fechaResultado,
                  // Los documentos firmados son otros registros: se cargan en la recarga siguiente (los originales ya no son visibles).
                  documentos: [],
                }
              : s,
          );
          this.cargar(guid, { silencioso: true });
        },
        error: (error: unknown) => this.alFallar(guid, error, 'firmar'),
      });
  }

  /** Rechaza con un motivo obligatorio (máx. 300 caracteres). */
  rechazar(motivo: string): void {
    const guid = this.guid();
    const texto = motivo.trim();
    if (!guid || this.enviando() !== null || this.vista() !== 'Pendiente') return;
    if (!texto || texto.length > MOTIVO_MAXIMO) return;

    this.enviando.set('rechazar');
    this.errorAccion.set(null);
    this.service.rechazar(guid, texto).subscribe({
      next: (resultado) => {
        this.enviando.set(null);
        this.completadoAhora.set(true);
        this.solicitud.update((s) =>
          s
            ? {
                ...s,
                estado: 'Rechazada',
                puedeFirmar: false,
                motivoRechazo: texto,
                fechaResultado: resultado.fechaResultado,
                documentos: [],
              }
            : s,
        );
        this.cargar(guid, { silencioso: true });
      },
      error: (error: unknown) => this.alFallar(guid, error, 'rechazar'),
    });
  }

  private alFallar(guid: string, error: unknown, accion: 'firmar' | 'rechazar'): void {
    this.enviando.set(null);
    const detalle = describirErrorFirma(error, accion);
    this.errorAccion.set(detalle);
    // Si el estado cambió en el servidor (ya firmada, vencida, rechazada...), se refleja sin recargar la página.
    if (detalle.tipo === 'negocio' || detalle.tipo === 'no-encontrada') {
      this.cargar(guid, { silencioso: true });
    }
  }
}
