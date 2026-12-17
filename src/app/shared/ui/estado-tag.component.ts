import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TagModule } from 'primeng/tag';

/** Etiqueta Activo/Inactivo reutilizada por las tablas. */
@Component({
  selector: 'app-estado-tag',
  imports: [TagModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p-tag
    [severity]="activo() ? 'success' : 'danger'"
    [value]="activo() ? 'Activo' : 'Inactivo'"
  />`,
})
export class EstadoTagComponent {
  readonly activo = input.required<boolean>();
}
