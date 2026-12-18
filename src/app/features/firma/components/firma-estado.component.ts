import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { FirmaSolicitud } from '../models/firma.models';
import { VistaFirma } from '../services/firma-flow.store';
import { ErrorFirma, formatearFecha } from '../utils/firma.utils';

interface Mensaje {
  tono: 'ok' | 'info' | 'aviso' | 'error';
  titulo: string;
  texto: string;
}

/** Mensaje de estado terminal o de error (no encontrada, vencida, firmada, rechazada, anulada...). Admite contenido proyectado. */
@Component({
  selector: 'app-firma-estado',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="estado" [class]="'estado estado--' + mensaje().tono" aria-labelledby="estado-titulo">
      <span class="estado__icono" aria-hidden="true">{{ icono() }}</span>
      <h1 id="estado-titulo" class="estado__titulo" tabindex="-1">{{ mensaje().titulo }}</h1>
      <p class="estado__texto">{{ mensaje().texto }}</p>
      @if (reintentable()) {
        <button type="button" class="btn btn--primario" (click)="reintentar.emit()">Reintentar</button>
      }
      <ng-content />
    </section>
  `,
  styles: `
    .estado { text-align: center; border-radius: var(--firma-radio); padding: 1.5rem 1.1rem; border: 1px solid var(--firma-borde); background: var(--firma-card); display: grid; gap: .6rem; justify-items: center; }
    .estado__icono { width: 3rem; height: 3rem; border-radius: 50%; display: grid; place-items: center; font-size: 1.5rem; font-weight: 700; background: var(--firma-borde); }
    .estado--ok .estado__icono { background: var(--firma-ok-fondo); color: var(--firma-ok); }
    .estado--aviso .estado__icono { background: var(--firma-aviso-fondo); color: var(--firma-aviso-texto); }
    .estado--error .estado__icono { background: var(--firma-error-fondo); color: var(--firma-error); }
    .estado__titulo { margin: 0; font-size: 1.35rem; line-height: 1.25; }
    .estado__titulo:focus { outline: none; }
    .estado__texto { margin: 0; color: var(--firma-suave); max-width: 34rem; }
  `,
})
export class FirmaEstadoComponent {
  readonly vista = input.required<VistaFirma>();
  readonly solicitud = input<FirmaSolicitud | null>(null);
  readonly error = input<ErrorFirma | null>(null);
  readonly completadoAhora = input(false);
  readonly reintentar = output<void>();

  protected readonly reintentable = computed(() => this.vista() === 'error-carga' && !!this.error()?.reintentable);

  protected readonly icono = computed(() => {
    switch (this.mensaje().tono) {
      case 'ok':
        return '✓';
      case 'error':
        return '!';
      case 'aviso':
        return '⏱';
      default:
        return 'i';
    }
  });

  protected readonly mensaje = computed<Mensaje>(() => {
    const s = this.solicitud();
    switch (this.vista()) {
      case 'no-encontrada':
        return {
          tono: 'error',
          titulo: 'No encontramos la solicitud',
          texto: 'El enlace es incorrecto o ya no existe. Verifique que lo copió completo o pida que le reenvíen el correo.',
        };
      case 'error-carga':
        return {
          tono: 'error',
          titulo: 'No pudimos cargar la solicitud',
          texto: this.error()?.mensaje ?? 'Ocurrió un problema. Intente de nuevo en unos minutos.',
        };
      case 'Vencida':
        return {
          tono: 'aviso',
          titulo: 'La solicitud venció',
          texto: `El plazo para firmar terminó el ${formatearFecha(s?.fechaVigencia)}. Pida a quien se la envió que genere una nueva solicitud.`,
        };
      case 'Firmada':
        return {
          tono: 'ok',
          titulo: this.completadoAhora() ? 'Documento firmado' : 'Este documento ya fue firmado',
          texto: [
            this.completadoAhora()
              ? 'Su firma se registró correctamente.'
              : 'No necesita hacer nada más.',
            s?.fechaResultado ? `Fecha: ${formatearFecha(s.fechaResultado)}.` : '',
            'Puede revisar y descargar su copia firmada a continuación.',
          ]
            .filter(Boolean)
            .join(' '),
        };
      case 'Rechazada':
        return {
          tono: 'info',
          titulo: 'Solicitud rechazada',
          texto: s?.motivoRechazo
            ? `La solicitud fue rechazada. Motivo registrado: “${s.motivoRechazo}”.`
            : 'La solicitud fue rechazada y ya no se puede firmar.',
        };
      case 'Anulada':
        return {
          tono: 'info',
          titulo: 'Solicitud anulada',
          texto: 'Quien envió esta solicitud la anuló. No necesita hacer nada.',
        };
      case 'NoDisponible':
        return {
          tono: 'info',
          titulo: 'Solicitud no disponible',
          texto: 'Esta solicitud ya no admite acciones. Si cree que es un error, comuníquese con quien se la envió.',
        };
      default:
        return { tono: 'info', titulo: 'Un momento', texto: '' };
    }
  });

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef);
    // Al completar una acción, el foco pasa al título para que lectores de pantalla anuncien el resultado.
    afterNextRender(() => {
      if (this.completadoAhora()) el.nativeElement.querySelector<HTMLElement>('h1')?.focus();
    });
  }
}
