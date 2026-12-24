import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { errorDetail } from '../../../core/api/api-error';
import { FieldErrorComponent } from '../../../shared/ui/field-error.component';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { UsuarioEntidadActualizar, UsuarioEntidadCrear } from '../models/usuario-entidad.models';
import { UsuariosEntidadService } from '../services/usuarios-entidad.service';

interface PermisoOpcion {
  label: string;
  value: number;
}

@Component({
  selector: 'app-usuario-form',
  imports: [
    ReactiveFormsModule,
    InputTextModule,
    SelectModule,
    ButtonModule,
    ToggleSwitchModule,
    FieldErrorComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './usuario-form.component.html',
})
export class UsuarioFormComponent implements OnInit {
  private readonly service = inject(UsuariosEntidadService);
  private readonly notifications = inject(NotificationService);

  /** Id del usuario a editar; `null` para crear uno nuevo. */
  readonly idUsuario = input<number | null>(null);
  /** Se emite al terminar (guardado correcto o cancelación). */
  readonly closed = output<void>();

  protected readonly permisos = signal<PermisoOpcion[]>([]);

  protected readonly form = new FormGroup({
    nombres: new FormControl('', { nonNullable: true, validators: Validators.required }),
    apellidos: new FormControl('', { nonNullable: true, validators: Validators.required }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    permisoVisualizacionId: new FormControl<number | null>(null, Validators.required),
    estaActivo: new FormControl(true, { nonNullable: true }),
  });

  constructor() {
    effect(() => {
      const id = this.idUsuario();
      if (id) {
        this.cargarUsuario(id);
      } else {
        this.form.reset();
      }
    });
  }

  ngOnInit(): void {
    this.service.getPermisosVisualizacion().subscribe({
      next: (resp) =>
        this.permisos.set(resp.datos.map((p) => ({ label: p.descripcion, value: p.id }))),
      error: () => this.notifications.error('Error', 'No se pudieron cargar los permisos'),
    });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notifications.warn('Formulario inválido', 'Complete los campos obligatorios');
      return;
    }

    const id = this.idUsuario();
    if (id) {
      const payload = this.buildUpdatePayload(id);
      // Solo viaja el id: no hubo cambios, se evita una actualización vacía.
      if (Object.keys(payload).length === 1) {
        this.notifications.info('Sin cambios', 'No se realizaron modificaciones');
        return;
      }
      this.actualizar(payload);
    } else {
      this.crear(this.form.getRawValue() as UsuarioEntidadCrear);
    }
  }

  cerrar(): void {
    this.form.reset();
    this.closed.emit();
  }

  private crear(payload: UsuarioEntidadCrear): void {
    this.service.crear(payload).subscribe({
      next: () => {
        this.notifications.success('Éxito', 'Usuario creado correctamente');
        this.cerrar();
      },
      error: (err) =>
        this.notifications.error('Error', errorDetail(err, 'No se pudo crear el usuario')),
    });
  }

  private actualizar(payload: UsuarioEntidadActualizar): void {
    this.service.actualizar(payload).subscribe({
      next: () => {
        this.notifications.success('Éxito', 'Usuario actualizado correctamente');
        this.cerrar();
      },
      error: (err) =>
        this.notifications.error('Error', errorDetail(err, 'No se pudo actualizar el usuario')),
    });
  }

  private cargarUsuario(id: number): void {
    this.service.getById(id).subscribe({
      next: ({ datos }) =>
        this.form.patchValue({
          nombres: datos.nombres,
          apellidos: datos.apellidos,
          email: datos.email,
          permisoVisualizacionId: datos.permisoVisualizacionId,
          estaActivo: datos.estaActivo,
        }),
      error: () =>
        this.notifications.error('Error', 'No se pudo cargar la información del usuario'),
    });
  }

  /** `id` más únicamente los campos modificados (dirty) por el usuario. */
  private buildUpdatePayload(id: number): UsuarioEntidadActualizar {
    const payload: Record<string, unknown> = { id };
    for (const [key, control] of Object.entries(this.form.controls)) {
      if (control.dirty) payload[key] = control.value;
    }
    return payload as UsuarioEntidadActualizar;
  }
}
