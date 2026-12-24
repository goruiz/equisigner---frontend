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
import { Tone } from '../../../shared/ui/tone';
import { VistaFirma } from '../services/firma-flow.store';
import { ErrorFirma, formatearFecha } from '../utils/firma.utils';

interface Mensaje {
  tono: Tone;
  icono: string;
  titulo: string;
  texto: string;
}

/** Mensaje de estado terminal o de error (no encontrada, vencida, firmada, rechazada, anulada...). Admite contenido proyectado. */
@Component({
  selector: 'app-firma-estado',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      [class]="'empty-state empty-state--card empty-state--' + mensaje().tono"
      aria-labelledby="estado-titulo"
    >
      <span class="empty-state__icon" aria-hidden="true"><i [class]="mensaje().icono"></i></span>
      <h1 id="estado-titulo" class="empty-state__title" tabindex="-1">{{ mensaje().titulo }}</h1>
      <p class="empty-state__text">{{ mensaje().texto }}</p>
      @if (reintentable()) {
        <button type="button" class="btn btn--primary" (click)="reintentar.emit()">
          Reintentar
        </button>
      }
      <ng-content />
      <a
        [class]="'btn ' + (reintentable() ? 'btn--secondary' : 'btn--primary')"
        href="/"
        data-testid="volver-inicio"
      >
        <i class="pi pi-home" aria-hidden="true"></i> Volver al inicio
      </a>
    </section>
  `,
})
export class FirmaEstadoComponent {
  readonly vista = input.required<VistaFirma>();
  readonly solicitud = input<FirmaSolicitud | null>(null);
  readonly error = input<ErrorFirma | null>(null);
  readonly completadoAhora = input(false);
  readonly reintentar = output<void>();

  protected readonly reintentable = computed(
    () => this.vista() === 'error-carga' && !!this.error()?.reintentable,
  );

  protected readonly mensaje = computed<Mensaje>(() => {
    const s = this.solicitud();
    switch (this.vista()) {
      case 'no-encontrada':
        return {
          tono: 'danger',
          icono: 'pi pi-exclamation-triangle',
          titulo: 'No encontramos la solicitud',
          texto:
            'El enlace es incorrecto o ya no existe. Verifique que lo copió completo o pida que le reenvíen el correo.',
        };
      case 'error-carga':
        return {
          tono: 'danger',
          icono: 'pi pi-exclamation-triangle',
          titulo: 'No pudimos cargar la solicitud',
          texto: this.error()?.mensaje ?? 'Ocurrió un problema. Intente de nuevo en unos minutos.',
        };
      case 'Vencida':
        return {
          tono: 'warn',
          icono: 'pi pi-clock',
          titulo: 'La solicitud venció',
          texto: `El plazo para firmar terminó el ${formatearFecha(s?.fechaVigencia)}. Pida a quien se la envió que genere una nueva solicitud.`,
        };
      case 'Firmada':
        return {
          tono: 'success',
          icono: 'pi pi-check',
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
          icono: 'pi pi-info-circle',
          titulo: 'Solicitud rechazada',
          texto: s?.motivoRechazo
            ? `La solicitud fue rechazada. Motivo registrado: “${s.motivoRechazo}”.`
            : 'La solicitud fue rechazada y ya no se puede firmar.',
        };
      case 'Anulada':
        return {
          tono: 'info',
          icono: 'pi pi-info-circle',
          titulo: 'Solicitud anulada',
          texto: 'Quien envió esta solicitud la anuló. No necesita hacer nada.',
        };
      case 'NoDisponible':
        return {
          tono: 'info',
          icono: 'pi pi-info-circle',
          titulo: 'Solicitud no disponible',
          texto:
            'Esta solicitud ya no admite acciones. Si cree que es un error, comuníquese con quien se la envió.',
        };
      default:
        return { tono: 'info', icono: 'pi pi-info-circle', titulo: 'Un momento', texto: '' };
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
