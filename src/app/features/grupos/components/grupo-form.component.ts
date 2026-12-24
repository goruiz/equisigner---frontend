import { ChangeDetectionStrategy, Component, effect, inject, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { errorDetail } from '../../../core/api/api-error';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { FieldErrorComponent } from '../../../shared/ui/field-error.component';
import { GruposService } from '../services/grupos.service';

@Component({
  selector: 'app-grupo-form',
  imports: [
    ReactiveFormsModule,
    InputTextModule,
    ButtonModule,
    ToggleSwitchModule,
    FieldErrorComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './grupo-form.component.html',
})
export class GrupoFormComponent {
  private readonly service = inject(GruposService);
  private readonly notifications = inject(NotificationService);

  /** Id del grupo a editar; `null` para crear uno nuevo. */
  readonly idGrupo = input<number | null>(null);
  /** Se emite al terminar (guardado correcto o cancelación). */
  readonly closed = output<void>();

  protected readonly form = new FormGroup({
    nombreGrupo: new FormControl('', { nonNullable: true, validators: Validators.required }),
    estaActivo: new FormControl(true, { nonNullable: true }),
  });

  constructor() {
    effect(() => {
      const id = this.idGrupo();
      if (id) {
        this.cargarGrupo(id);
      } else {
        this.form.reset({ nombreGrupo: '', estaActivo: true });
      }
    });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notifications.warn('Formulario inválido', 'Complete el nombre del grupo');
      return;
    }

    const id = this.idGrupo();
    const { nombreGrupo, estaActivo } = this.form.getRawValue();
    const peticion = id
      ? this.service.actualizar({ id, nombreGrupo, estaActivo })
      : this.service.crear(nombreGrupo);

    peticion.subscribe({
      next: () => {
        this.notifications.success(
          'Éxito',
          id ? 'Grupo actualizado correctamente' : 'Grupo creado correctamente',
        );
        this.cerrar();
      },
      error: (err) =>
        this.notifications.error(
          'Error',
          errorDetail(err, id ? 'No se pudo actualizar el grupo' : 'No se pudo crear el grupo'),
        ),
    });
  }

  cerrar(): void {
    this.form.reset({ nombreGrupo: '', estaActivo: true });
    this.closed.emit();
  }

  private cargarGrupo(id: number): void {
    this.service.getById(id).subscribe({
      next: (resp) => this.form.patchValue(resp.datos.grupo),
      error: () => this.notifications.error('Error', 'No se pudo cargar el grupo'),
    });
  }
}
