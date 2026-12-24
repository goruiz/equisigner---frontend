import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Tone } from './tone';

/** Insignia con el tono según el estado de la solicitud (Pendiente, Firmado, Rechazado, Anulado, Fallido…). */
@Component({
  selector: 'app-solicitud-estado-tag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span [class]="'badge badge--dot badge--' + tono()">{{ descripcion() }}</span>`,
})
export class SolicitudEstadoTagComponent {
  readonly descripcion = input.required<string>();

  protected readonly tono = computed<Tone>(() => {
    const d = this.descripcion().toLowerCase();
    if (/firmad|complet|exit/.test(d)) return 'success';
    if (/pendiente|proceso|enviad/.test(d)) return 'warn';
    if (/rechaz|fall|error/.test(d)) return 'danger';
    if (/anulad|cancel|expirad|vencid/.test(d)) return 'neutral';
    return 'info';
  });
}
