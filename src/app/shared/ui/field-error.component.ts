import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Mensaje de error bajo un campo de formulario: `<app-field-error>Ingrese el nombre.</app-field-error>`. */
@Component({
  selector: 'app-field-error',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'field__error' },
  template: `<i class="pi pi-exclamation-circle" aria-hidden="true"></i
    ><span><ng-content /></span>`,
})
export class FieldErrorComponent {}
