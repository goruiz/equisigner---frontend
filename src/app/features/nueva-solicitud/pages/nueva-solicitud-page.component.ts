import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  OnInit,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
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
import {
  MensajesError,
  Validadores,
  mensajeError,
  normalizarCelular,
} from '../../../shared/validators/form-validators';
import { SolicitudesService } from '../../solicitudes/services/solicitudes.service';
import {
  CrearSolicitudPeticion,
  MAX_ARCHIVOS,
  MAX_BYTES_ARCHIVO,
} from '../models/nueva-solicitud.models';
import { NuevaSolicitudService, archivoABase64 } from '../services/nueva-solicitud.service';

interface Opcion {
  label: string;
  value: string;
}

type Paso = 1 | 2 | 3;
type Campo = 'entidadId' | 'identificacion' | 'email' | 'celular' | 'codigo' | 'emailNotificantes';

/** Pasos del asistente, con los campos del formulario que valida cada uno (el 2.º valida los PDF). */
const PASOS: readonly { n: Paso; titulo: string; campos: readonly Campo[] }[] = [
  { n: 1, titulo: 'Firmante', campos: ['entidadId', 'identificacion', 'celular', 'email'] },
  { n: 2, titulo: 'Documentos', campos: [] },
  { n: 3, titulo: 'Envío', campos: ['codigo', 'emailNotificantes'] },
];

const MENSAJES: Record<Campo, MensajesError> = {
  entidadId: { required: 'Seleccione una entidad.' },
  identificacion: {
    required: 'Ingrese la cédula (10 dígitos) o el RUC (13 dígitos).',
    identificacion: 'Cédula o RUC no válido. Revise los dígitos: son 10 (cédula) o 13 (RUC).',
  },
  celular: {
    required: 'Ingrese el celular del firmante.',
    celular:
      'Celular no válido. Use 10 dígitos que empiecen con 09 (0991234567) o el formato +593…',
  },
  email: {
    required: 'Ingrese el correo del firmante.',
    correo: 'Correo no válido, p. ej. firmante@correo.com.',
    email: 'Correo no válido, p. ej. firmante@correo.com.',
    maxlength: 'Máximo 200 caracteres.',
  },
  codigo: { maxlength: 'Máximo 100 caracteres.' },
  emailNotificantes: {
    listaCorreos: 'Revise los correos: deben ser válidos y estar separados por comas.',
  },
};

/**
 * Pantalla "Nueva solicitud": asistente de tres pasos (firmante → documentos → envío) que se puede recorrer
 * hacia atrás sin perder lo escrito. Cada paso se valida antes de avanzar. Al crear la solicitud se abre
 * directamente la página de firma.
 */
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
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  protected readonly pasos = PASOS;
  protected readonly paso = signal<Paso>(1);
  protected readonly maxArchivos = MAX_ARCHIVOS;
  protected readonly entidades = signal<Opcion[]>([]);
  protected readonly archivos = signal<File[]>([]);
  protected readonly errorArchivos = signal<string | null>(null);
  protected readonly arrastrando = signal(false);
  protected readonly enviando = signal(false);

  protected readonly form = new FormGroup({
    entidadId: new FormControl<string | null>(null, Validators.required),
    identificacion: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validadores.identificacion],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.email,
        Validadores.correo,
        Validators.maxLength(200),
      ],
    }),
    celular: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validadores.celular],
    }),
    codigo: new FormControl('', { nonNullable: true, validators: Validators.maxLength(100) }),
    emailNotificantes: new FormControl('', {
      nonNullable: true,
      validators: Validadores.listaCorreos,
    }),
    envioLink: new FormControl(false, { nonNullable: true }),
  });

  /** Nombre de la entidad elegida, para el resumen del último paso. */
  protected readonly entidadElegida = computed(() => {
    const id = this.form.controls.entidadId.value;
    return this.entidades().find((e) => e.value === id)?.label ?? '';
  });

  ngOnInit(): void {
    this.catalogos.getEntidades().subscribe({
      next: (resp) =>
        this.entidades.set(resp?.datos?.map((e) => ({ label: e.descripcion, value: e.id })) ?? []),
      error: (err) =>
        this.notifications.error('Error', errorDetail(err, 'No se pudieron cargar las entidades')),
    });
  }

  /** Mensaje de error del campo una vez que el usuario lo tocó (o intentó avanzar), o `null`. */
  protected error(campo: Campo): string | null {
    const control = this.form.controls[campo];
    return control.touched || control.dirty ? mensajeError(control, MENSAJES[campo]) : null;
  }

  // ───────────── Navegación entre pasos ─────────────

  /** Vuelve a un paso anterior (los datos se conservan). Avanzar solo es posible con «Siguiente». */
  protected irAPaso(destino: Paso): void {
    if (destino < this.paso()) this.mostrar(destino);
  }

  protected anterior(): void {
    if (this.paso() > 1) this.mostrar((this.paso() - 1) as Paso);
  }

  protected siguiente(): void {
    const actual = this.paso();
    if (!this.validarPaso(actual)) {
      this.notifications.warn('Revise este paso', 'Corrija los campos marcados para continuar');
      return;
    }
    if (actual < 3) this.mostrar((actual + 1) as Paso);
  }

  /** Enter o el botón principal: avanza de paso y, en el último, crea la solicitud. */
  protected accionPrincipal(): void {
    if (this.paso() < 3) this.siguiente();
    else void this.enviar();
  }

  private mostrar(destino: Paso): void {
    this.paso.set(destino);
    // El foco pasa al título del paso: orienta a lectores de pantalla y devuelve la vista arriba.
    afterNextRender(
      () => this.host.nativeElement.querySelector<HTMLElement>('.step-title')?.focus(),
      { injector: this.injector },
    );
  }

  /** Marca como tocados los campos del paso y devuelve si es válido. */
  private validarPaso(n: Paso): boolean {
    const definicion = PASOS.find((p) => p.n === n)!;
    definicion.campos.forEach((c) => this.form.controls[c].markAsTouched());
    const camposOk = definicion.campos.every((c) => this.form.controls[c].valid);
    if (n !== 2) return camposOk;
    const errorArch = this.validarArchivos(this.archivos());
    this.errorArchivos.set(errorArch);
    return !errorArch;
  }

  // ───────────── Archivos ─────────────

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

  // ───────────── Envío ─────────────

  private async enviar(): Promise<void> {
    // Si algún paso anterior quedó inválido (p. ej. se editó al volver), se regresa al primero con errores.
    const invalido = PASOS.find((p) => !this.validarPaso(p.n));
    if (invalido) {
      this.mostrar(invalido.n);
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
        celular: normalizarCelular(v.celular.trim()),
        envioLink: v.envioLink ? 1 : 0,
        archivo: await Promise.all(this.archivos().map(archivoABase64)),
      };
      if (v.codigo.trim()) peticion.codigo = v.codigo.trim();
      const notificantes = this.limpiarLista(v.emailNotificantes);
      if (notificantes) peticion.emailNotificantes = notificantes;

      this.servicio.crear(peticion).subscribe({
        next: (solicitud) => {
          this.enviando.set(false);
          this.notifications.success('Éxito', 'Solicitud creada');
          void this.router.navigate(['/firmar', solicitud.id]);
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

  /** «a@x.com , b@y.org,» → «a@x.com,b@y.org» (formato que espera el backend: separado por comas). */
  private limpiarLista(valor: string): string {
    return valor
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean)
      .join(',');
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
