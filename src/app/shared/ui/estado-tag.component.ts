import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Insignia Activo/Inactivo reutilizada por las tablas. «Inactivo» es neutro: no es un error. */
@Component({
  selector: 'app-estado-tag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span [class]="'badge badge--dot badge--' + (activo() ? 'success' : 'neutral')">{{
    activo() ? 'Activo' : 'Inactivo'
  }}</span>`,
})
export class EstadoTagComponent {
  readonly activo = input.required<boolean>();
}
