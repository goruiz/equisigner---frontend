import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Cabecera estándar de pantalla: icono, título, subtítulo y (proyectadas) acciones principales a la derecha. */
@Component({
  selector: 'app-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'page-header' },
  template: `
    <div class="page-header__text">
      @if (icon()) {
        <span class="page-header__icon" aria-hidden="true"><i [class]="icon()"></i></span>
      }
      <div>
        <h1 class="page-header__title">{{ title() }}</h1>
        @if (subtitle()) {
          <p class="page-header__subtitle">{{ subtitle() }}</p>
        }
      </div>
    </div>
    <div class="page-header__actions"><ng-content /></div>
  `,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  /** Clase PrimeIcons, p. ej. `pi pi-users`. */
  readonly icon = input<string>('');
}
