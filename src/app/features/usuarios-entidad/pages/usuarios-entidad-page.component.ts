import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { errorDetail } from '../../../core/api/api-error';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { PageHeaderComponent } from '../../../shared/ui/page-header.component';
import { UsuarioFormComponent } from '../components/usuario-form.component';
import { UsuariosTableComponent } from '../components/usuarios-table.component';
import { UsuariosEntidadService } from '../services/usuarios-entidad.service';

/** Pantalla "Usuarios Entidad" (solo administradores: ver `AdminAreaComponent`). */
@Component({
  selector: 'app-usuarios-entidad-page',
  imports: [
    ButtonModule,
    DialogModule,
    PageHeaderComponent,
    UsuariosTableComponent,
    UsuarioFormComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <app-page-header
        title="Usuarios Entidad"
        subtitle="Defina quién puede entrar y qué permiso tiene: Administrador (ve todo) o Visualizador (solo lo suyo)."
        icon="pi pi-id-card"
      >
        <p-button label="Nuevo usuario" icon="pi pi-plus" (onClick)="nuevo()" />
      </app-page-header>

      <section class="card card--flush" aria-label="Listado de usuarios">
        <app-usuarios-table (edit)="editar($event)" (remove)="confirmarEliminar($event)" />
      </section>

      <p-dialog
        [header]="idUsuario() ? 'Editar usuario' : 'Nuevo usuario'"
        [visible]="displayModal()"
        (visibleChange)="!$event && cerrarModal()"
        [modal]="true"
        [draggable]="false"
        [style]="{ width: '36rem', maxWidth: '95vw' }"
      >
        @if (displayModal()) {
          <app-usuario-form [idUsuario]="idUsuario()" (closed)="cerrarModal()" />
        }
      </p-dialog>
    </div>
  `,
})
export class UsuariosEntidadPageComponent {
  private readonly service = inject(UsuariosEntidadService);
  private readonly notifications = inject(NotificationService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly table = viewChild.required(UsuariosTableComponent);

  protected readonly displayModal = signal(false);
  protected readonly idUsuario = signal<number | null>(null);

  protected nuevo(): void {
    this.idUsuario.set(null);
    this.displayModal.set(true);
  }

  protected editar(id: number): void {
    this.idUsuario.set(id);
    this.displayModal.set(true);
  }

  protected cerrarModal(): void {
    this.displayModal.set(false);
    this.idUsuario.set(null);
    this.table().loadData();
  }

  /** Pide confirmación antes de borrar: la acción no se puede deshacer. */
  protected confirmarEliminar(id: number): void {
    this.confirmation.confirm({
      header: 'Eliminar usuario',
      message: '¿Seguro que desea eliminar este usuario? Esta acción no se puede deshacer.',
      icon: 'pi pi-exclamation-triangle',
      rejectLabel: 'Cancelar',
      rejectButtonProps: { severity: 'secondary', outlined: true },
      acceptLabel: 'Sí, eliminar',
      acceptButtonProps: { severity: 'danger' },
      accept: () => this.eliminar(id),
    });
  }

  protected eliminar(id: number): void {
    this.service.eliminar(id).subscribe({
      next: () => {
        this.notifications.success('Usuario eliminado', 'El usuario se eliminó correctamente');
        this.table().loadData();
      },
      error: (err) =>
        this.notifications.error('Error', errorDetail(err, 'No se pudo eliminar el usuario')),
    });
  }
}
