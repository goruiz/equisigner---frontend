import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { errorDetail } from '../../../core/api/api-error';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { PageHeaderComponent } from '../../../shared/ui/page-header.component';
import { GrupoEntidadesDialogComponent } from '../components/grupo-entidades-dialog.component';
import { GrupoFormComponent } from '../components/grupo-form.component';
import { GrupoUsuariosDialogComponent } from '../components/grupo-usuarios-dialog.component';
import { GruposTableComponent } from '../components/grupos-table.component';
import { Grupo } from '../models/grupo.models';
import { GruposService } from '../services/grupos.service';

/** Pantalla "Grupos" (solo administradores: ver `AdminAreaComponent`). */
@Component({
  selector: 'app-grupos-page',
  imports: [
    ButtonModule,
    DialogModule,
    PageHeaderComponent,
    GruposTableComponent,
    GrupoFormComponent,
    GrupoEntidadesDialogComponent,
    GrupoUsuariosDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <app-page-header
        title="Grupos"
        subtitle="Agrupe entidades y usuarios: un Visualizador solo ve las solicitudes de las entidades de sus grupos."
        icon="pi pi-sitemap"
      >
        <p-button label="Nuevo grupo" icon="pi pi-plus" (onClick)="nuevo()" />
      </app-page-header>

      <app-grupo-entidades-dialog [grupo]="grupoEntidades()" (closed)="grupoEntidades.set(null)" />
      <app-grupo-usuarios-dialog [grupo]="grupoUsuarios()" (closed)="grupoUsuarios.set(null)" />

      <section class="card card--flush" aria-label="Listado de grupos">
        <app-grupos-table
          (edit)="editar($event)"
          (remove)="confirmarEliminar($event)"
          (manageEntities)="grupoEntidades.set($event)"
          (manageUsers)="grupoUsuarios.set($event)"
        />
      </section>

      <p-dialog
        [header]="idGrupo() ? 'Editar grupo' : 'Nuevo grupo'"
        [visible]="displayModal()"
        (visibleChange)="!$event && cerrarModal()"
        [modal]="true"
        [draggable]="false"
        [style]="{ width: '30rem', maxWidth: '95vw' }"
      >
        @if (displayModal()) {
          <app-grupo-form [idGrupo]="idGrupo()" (closed)="cerrarModal()" />
        }
      </p-dialog>
    </div>
  `,
})
export class GruposPageComponent {
  private readonly service = inject(GruposService);
  private readonly notifications = inject(NotificationService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly table = viewChild.required(GruposTableComponent);

  protected readonly displayModal = signal(false);
  protected readonly idGrupo = signal<number | null>(null);
  protected readonly grupoEntidades = signal<Grupo | null>(null);
  protected readonly grupoUsuarios = signal<Grupo | null>(null);

  protected nuevo(): void {
    this.idGrupo.set(null);
    this.displayModal.set(true);
  }

  protected editar(id: number): void {
    this.idGrupo.set(id);
    this.displayModal.set(true);
  }

  protected cerrarModal(): void {
    this.displayModal.set(false);
    this.idGrupo.set(null);
    this.table().loadData();
  }

  /** Pide confirmación antes de borrar: la acción no se puede deshacer. */
  protected confirmarEliminar(id: number): void {
    this.confirmation.confirm({
      header: 'Eliminar grupo',
      message: '¿Seguro que desea eliminar este grupo? Esta acción no se puede deshacer.',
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
        this.notifications.success('Grupo eliminado', 'El grupo se eliminó correctamente');
        this.table().loadData();
      },
      error: (err) =>
        this.notifications.error('Error', errorDetail(err, 'No se pudo eliminar el grupo')),
    });
  }
}
