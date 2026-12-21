import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { InputTextModule } from 'primeng/inputtext';
import { PanelModule } from 'primeng/panel';
import { SelectModule } from 'primeng/select';
import { errorDetail } from '../../../core/api/api-error';
import { NotificationService } from '../../../shared/notifications/notification.service';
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
  value: number;
}

/** Pantalla "Nueva solicitud": sube PDF y crea la solicitud de firma; luego permite firmar o copiar el enlace. */
@Component({
  selector: 'app-nueva-solicitud-page',
  imports: [
    ReactiveFormsModule,
    PanelModule,
    ButtonModule,
    CheckboxModule,
    InputTextModule,
    SelectModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .form-grid { display: flex; flex-direction: column; gap: 1rem; max-width: 40rem; }
    .form-field { display: flex; flex-direction: column; gap: 0.4rem; }
    .form-inline { display: flex; align-items: center; gap: 0.5rem; }
    .form-actions { display: flex; gap: 0.5rem; margin-top: 0.5rem; }
    .error { color: var(--p-red-500, #dc2626); font-size: 0.85rem; }
    .archivos { margin: 0; padding-left: 1.2rem; }
    .resultado { display: flex; flex-direction: column; gap: 0.75rem; max-width: 40rem; }
    .enlace { word-break: break-all; font-family: monospace; }
  `,
  template: `
    <p-panel header="Nueva solicitud de firma">
      @if (creada(); as sol) {
        <div class="resultado" role="status">
          <strong>Solicitud creada correctamente.</strong>
          <span>ID: {{ sol.id }}</span>
          <span class="enlace">{{ enlace(sol) }}</span>
          <div class="form-actions">
            <p-button label="Firmar ahora" icon="pi pi-pencil" (onClick)="firmar(sol)" />
            <p-button
              label="Copiar enlace"
              icon="pi pi-copy"
              severity="secondary"
              (onClick)="copiar(sol)"
            />
            <p-button
              label="Nueva solicitud"
              icon="pi pi-plus"
              severity="secondary"
              [text]="true"
              (onClick)="reiniciar()"
            />
          </div>
        </div>
      } @else {
        <form class="form-grid" [formGroup]="form" (ngSubmit)="enviar()" novalidate>
          <div class="form-field">
            <label for="entidad">Entidad *</label>
            <p-select
              inputId="entidad"
              [options]="entidades()"
              optionLabel="label"
              optionValue="value"
              placeholder="Seleccione una entidad"
              formControlName="entidad"
              [filter]="true"
              filterMatchMode="contains"
              appendTo="body"
            />
            @if (invalido('entidad')) {
              <small class="error">Seleccione una entidad.</small>
            }
          </div>

          <div class="form-field">
            <label for="identificacion">Identificación del firmante *</label>
            <input pInputText id="identificacion" formControlName="identificacion" maxlength="20" />
            @if (invalido('identificacion')) {
              <small class="error">La identificación es obligatoria (máx. 20).</small>
            }
          </div>

          <div class="form-field">
            <label for="email">Correo del firmante *</label>
            <input pInputText id="email" type="email" formControlName="email" maxlength="200" />
            @if (invalido('email')) {
              <small class="error">Ingrese un correo válido.</small>
            }
          </div>

          <div class="form-field">
            <label for="celular">Celular del firmante *</label>
            <input pInputText id="celular" formControlName="celular" maxlength="20" />
            @if (invalido('celular')) {
              <small class="error">El celular es obligatorio (máx. 20).</small>
            }
          </div>

          <div class="form-field">
            <label for="codigo">Código / referencia</label>
            <input pInputText id="codigo" formControlName="codigo" maxlength="100" />
          </div>

          <div class="form-field">
            <label for="notificantes">Correos a notificar (opcional)</label>
            <input pInputText id="notificantes" formControlName="emailNotificantes" />
          </div>

          <div class="form-field">
            <label for="archivos">Documentos PDF * (hasta {{ maxArchivos }}, 20 MB c/u)</label>
            <input
              id="archivos"
              type="file"
              accept="application/pdf,.pdf"
              multiple
              (change)="seleccionar($event)"
            />
            @if (archivos().length) {
              <ul class="archivos">
                @for (a of archivos(); track $index) {
                  <li>{{ a.name }}</li>
                }
              </ul>
            }
            @if (errorArchivos(); as msg) {
              <small class="error" role="alert">{{ msg }}</small>
            }
          </div>

          <div class="form-inline">
            <p-checkbox inputId="envioLink" formControlName="envioLink" [binary]="true" />
            <label for="envioLink">Enviar el enlace de firma por correo al firmante</label>
          </div>

          <div class="form-actions">
            <p-button
              type="submit"
              label="Crear solicitud"
              icon="pi pi-send"
              [loading]="enviando()"
              [disabled]="enviando()"
            />
          </div>
        </form>
      }
    </p-panel>
  `,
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
  protected readonly enviando = signal(false);
  protected readonly creada = signal<SolicitudCreada | null>(null);

  protected readonly form = new FormGroup({
    entidad: new FormControl<number | null>(null, Validators.required),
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
        this.entidades.set(resp?.datos?.map((e) => ({ label: e.descipcion, value: e.id })) ?? []),
      error: (err) =>
        this.notifications.error('Error', errorDetail(err, 'No se pudieron cargar las entidades')),
    });
  }

  protected invalido(campo: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[campo];
    return c.invalid && (c.touched || c.dirty);
  }

  protected seleccionar(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    this.errorArchivos.set(this.validarArchivos(files));
    this.archivos.set(files);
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
        entidad: v.entidad as number,
        identificacion: v.identificacion.trim(),
        email: v.email.trim(),
        celular: v.celular.trim(),
        envioLink: v.envioLink ? 1 : 0,
        archivo: await Promise.all(this.archivos().map(archivoABase64)),
      };
      if (v.codigo.trim()) peticion.codigo = v.codigo.trim();
      if (v.emailNotificantes.trim()) peticion.emailNotificantes = v.emailNotificantes.trim();

      this.servicio.crear(peticion).subscribe({
        next: (resp) => {
          this.enviando.set(false);
          if (resp.codigo === 200 && resp.datos) {
            this.creada.set(resp.datos);
            this.notifications.success('Éxito', 'Solicitud creada');
          } else {
            this.notifications.error('Error', resp.mensaje ?? 'No se pudo crear la solicitud');
          }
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

  private validarArchivos(files: File[]): string | null {
    if (files.length === 0) return 'Seleccione al menos un PDF.';
    if (files.length > MAX_ARCHIVOS) return `Máximo ${MAX_ARCHIVOS} archivos.`;
    for (const f of files) {
      if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') return `"${f.name}" no es un PDF.`;
      if (f.size > MAX_BYTES_ARCHIVO) return `"${f.name}" supera los 20 MB.`;
      if (f.size === 0) return `"${f.name}" está vacío.`;
    }
    return null;
  }
}
