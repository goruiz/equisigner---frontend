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
import {
  MensajesError,
  Validadores,
  mensajeError,
} from '../../../shared/validators/form-validators';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { UsuarioEntidadActualizar, UsuarioEntidadCrear } from '../models/usuario-entidad.models';
import { UsuariosEntidadService } from '../services/usuarios-entidad.service';

const NOMBRE = [Validators.required, Validadores.nombrePersona, Validators.maxLength(60)];

const MENSAJES: Record<'nombres' | 'apellidos' | 'email' | 'permiso', MensajesError> = {
  nombres: {
    required: 'Ingrese los nombres.',
    nombre: 'Use solo letras (sin números ni símbolos).',
    maxlength: 'Máximo 60 caracteres.',
  },
  apellidos: {
    required: 'Ingrese los apellidos.',
    nombre: 'Use solo letras (sin números ni símbolos).',
    maxlength: 'Máximo 60 caracteres.',
  },
  email: {
    required: 'Ingrese el email.',
    correo: 'Ingrese un email válido, p. ej. nombre@empresa.com.',
    email: 'Ingrese un email válido, p. ej. nombre@empresa.com.',
    maxlength: 'Máximo 200 caracteres.',
  },
  permiso: { required: 'Seleccione un permiso.' },
};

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
    nombres: new FormControl('', { nonNullable: true, validators: NOMBRE }),
    apellidos: new FormControl('', { nonNullable: true, validators: NOMBRE }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.email,
        Validadores.correo,
        Validators.maxLength(200),
      ],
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

  /** Mensaje de error del campo (solo tras tocarlo), o `null`. */
  protected error(campo: 'nombres' | 'apellidos' | 'email' | 'permiso'): string | null {
    const control = this.form.controls[campo === 'permiso' ? 'permisoVisualizacionId' : campo];
    return control.touched ? mensajeError(control, MENSAJES[campo]) : null;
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
      this.crear(this.valoresLimpios() as UsuarioEntidadCrear);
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

  /** Valores del formulario sin espacios sobrantes en los textos. */
  private valoresLimpios() {
    const v = this.form.getRawValue();
    return {
      ...v,
      nombres: v.nombres.trim(),
      apellidos: v.apellidos.trim(),
      email: v.email.trim(),
    };
  }

  /** `id` más únicamente los campos modificados (dirty) por el usuario. */
  private buildUpdatePayload(id: number): UsuarioEntidadActualizar {
    const payload: Record<string, unknown> = { id };
    for (const [key, control] of Object.entries(this.form.controls)) {
      if (control.dirty)
        payload[key] = typeof control.value === 'string' ? control.value.trim() : control.value;
    }
    return payload as UsuarioEntidadActualizar;
  }
}
