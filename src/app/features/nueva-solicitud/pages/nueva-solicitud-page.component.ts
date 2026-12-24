import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { errorDetail } from '../../../core/api/api-error';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { FieldErrorComponent } from '../../../shared/ui/field-error.component';
import { PageHeaderComponent } from '../../../shared/ui/page-header.component';
import { SolicitudesService } from '../../solicitudes/services/solicitudes.service';
import {
  CrearSolicitudPeticion,
  MAX_ARCHIVOS,
  MAX_BYTES_ARCHIVO,
  SolicitudCreada,
} from '../models/nueva-solicitud.models';
import { NuevaSolicitudService, archivoABase64 } from '../services/nueva-solicitud.service';

interface Opcion {
  label: string;
  value: string;
}

/** Pantalla "Nueva solicitud": sube PDF y crea la solicitud de firma; luego permite firmar o copiar el enlace. */
@Component({
  selector: 'app-nueva-solicitud-page',
  imports: [
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    SelectModule,
    ToggleSwitchModule,
    PageHeaderComponent,
    FieldErrorComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './nueva-solicitud-page.component.html',
})
export class NuevaSolicitudPageComponent implements OnInit {
  private readonly servicio = inject(NuevaSolicitudService);
  private readonly catalogos = inject(SolicitudesService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  protected readonly maxArchivos = MAX_ARCHIVOS;
  protected readonly entidades = signal<Opcion[]>([]);
  protected readonly archivos = signal<File[]>([]);
  protected readonly errorArchivos = signal<string | null>(null);
  protected readonly arrastrando = signal(false);
  protected readonly enviando = signal(false);
  protected readonly creada = signal<SolicitudCreada | null>(null);

  protected readonly form = new FormGroup({
    entidadId: new FormControl<string | null>(null, Validators.required),
    identificacion: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(20)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(200)],
    }),
    celular: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(20)],
    }),
    codigo: new FormControl('', { nonNullable: true }),
    emailNotificantes: new FormControl('', { nonNullable: true }),
    envioLink: new FormControl(false, { nonNullable: true }),
  });

  ngOnInit(): void {
    this.catalogos.getEntidades().subscribe({
      next: (resp) =>
        this.entidades.set(resp?.datos?.map((e) => ({ label: e.descripcion, value: e.id })) ?? []),
      error: (err) =>
        this.notifications.error('Error', errorDetail(err, 'No se pudieron cargar las entidades')),
    });
  }

  protected invalido(campo: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[campo];
    return c.invalid && (c.touched || c.dirty);
  }

  /** Selección desde el explorador de archivos: se suma a los ya elegidos. */
  protected seleccionar(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    this.agregarArchivos(Array.from(input.files ?? []));
    input.value = '';
  }

  protected arrastrarSobre(evento: DragEvent): void {
    evento.preventDefault();
    this.arrastrando.set(true);
  }

  protected soltar(evento: DragEvent): void {
    evento.preventDefault();
    this.arrastrando.set(false);
    this.agregarArchivos(Array.from(evento.dataTransfer?.files ?? []));
  }

  protected quitar(indice: number): void {
    const restantes = this.archivos().filter((_, i) => i !== indice);
    this.archivos.set(restantes);
    this.errorArchivos.set(restantes.length ? this.validarArchivos(restantes) : null);
  }

  protected tamano(bytes: number): string {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  protected async enviar(): Promise<void> {
    this.form.markAllAsTouched();
    const errorArch = this.validarArchivos(this.archivos());
    this.errorArchivos.set(errorArch);
    if (this.form.invalid || errorArch) {
      this.notifications.warn('Formulario inválido', 'Revise los campos marcados');
      return;
    }
    if (this.enviando()) return;
    this.enviando.set(true);
    try {
      const v = this.form.getRawValue();
      const peticion: CrearSolicitudPeticion = {
        entidadId: v.entidadId as string,
        identificacion: v.identificacion.trim(),
        email: v.email.trim(),
        celular: v.celular.trim(),
        envioLink: v.envioLink ? 1 : 0,
        archivo: await Promise.all(this.archivos().map(archivoABase64)),
      };
      if (v.codigo.trim()) peticion.codigo = v.codigo.trim();
      if (v.emailNotificantes.trim()) peticion.emailNotificantes = v.emailNotificantes.trim();

      this.servicio.crear(peticion).subscribe({
        next: (solicitud) => {
          this.enviando.set(false);
          this.creada.set(solicitud);
          this.notifications.success('Éxito', 'Solicitud creada');
        },
        error: (err) => {
          this.enviando.set(false);
          this.notifications.error('Error', errorDetail(err, 'No se pudo crear la solicitud'));
        },
      });
    } catch {
      this.enviando.set(false);
      this.notifications.error('Error', 'No se pudo leer alguno de los archivos');
    }
  }

  /** Enlace de la página de firma (el mismo que recibe el firmante). */
  protected enlace(sol: SolicitudCreada): string {
    return sol.urlFirma || `${location.origin}/firmar/${sol.id}`;
  }

  protected firmar(sol: SolicitudCreada): void {
    void this.router.navigate(['/firmar', sol.id]);
  }

  protected copiar(sol: SolicitudCreada): void {
    navigator.clipboard.writeText(this.enlace(sol)).then(
      () => this.notifications.success('Copiado', 'Enlace copiado al portapapeles'),
      () => this.notifications.warn('No copiado', 'Copie el enlace manualmente'),
    );
  }

  protected reiniciar(): void {
    this.creada.set(null);
    this.archivos.set([]);
    this.errorArchivos.set(null);
    this.form.reset({ envioLink: false });
  }

  /** Suma archivos a la lista (sin duplicados por nombre y tamaño) y valida el conjunto. */
  private agregarArchivos(nuevos: File[]): void {
    if (nuevos.length === 0) return;
    const actuales = this.archivos();
    const sinDuplicar = nuevos.filter(
      (n) => !actuales.some((a) => a.name === n.name && a.size === n.size),
    );
    const todos = [...actuales, ...sinDuplicar];
    this.errorArchivos.set(this.validarArchivos(todos));
    this.archivos.set(todos);
  }

  private validarArchivos(files: File[]): string | null {
    if (files.length === 0) return 'Seleccione al menos un PDF.';
    if (files.length > MAX_ARCHIVOS) return `Máximo ${MAX_ARCHIVOS} archivos.`;
    for (const f of files) {
      if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf')
        return `"${f.name}" no es un PDF.`;
      if (f.size > MAX_BYTES_ARCHIVO) return `"${f.name}" supera los 20 MB.`;
      if (f.size === 0) return `"${f.name}" está vacío.`;
    }
    return null;
  }
}
