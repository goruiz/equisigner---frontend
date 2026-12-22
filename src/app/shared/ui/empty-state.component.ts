import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Mensaje amistoso cuando no hay datos (o no se tiene acceso): icono, título, explicación y acción opcional. */
@Component({
  selector: 'app-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="empty-state">
      <span class="empty-state__icon" aria-hidden="true"><i [class]="icon()"></i></span>
      <span class="empty-state__title">{{ title() }}</span>
      @if (text()) {
        <p class="empty-state__text">{{ text() }}</p>
      }
      <ng-content />
    </div>
  `,
})
export class EmptyStateComponent {
  readonly icon = input<string>('pi pi-inbox');
  readonly title = input.required<string>();
  readonly text = input<string>('');
}
