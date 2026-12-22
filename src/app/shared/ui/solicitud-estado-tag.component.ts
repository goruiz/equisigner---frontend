import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TagModule } from 'primeng/tag';

type Severidad = 'success' | 'info' | 'warn' | 'danger' | 'secondary';

/** Etiqueta con color según el estado de la solicitud (Pendiente, Firmado, Rechazado, Anulado, Fallido…). */
@Component({
  selector: 'app-solicitud-estado-tag',
  imports: [TagModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p-tag [severity]="severidad()" [value]="descripcion()" [rounded]="true" />`,
})
export class SolicitudEstadoTagComponent {
  readonly descripcion = input.required<string>();

  protected readonly severidad = computed<Severidad>(() => {
    const d = this.descripcion().toLowerCase();
    if (/firmad|complet|exit/.test(d)) return 'success';
    if (/pendiente|proceso|enviad/.test(d)) return 'warn';
    if (/rechaz|fall|error/.test(d)) return 'danger';
    if (/anulad|cancel|expirad|vencid/.test(d)) return 'secondary';
    return 'info';
  });
}
