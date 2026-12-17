import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { PanelModule } from 'primeng/panel';
import { ToolbarModule } from 'primeng/toolbar';
import { errorDetail } from '../../../core/api/api-error';
import { NotificationService } from '../../../shared/notifications/notification.service';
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
    PanelModule,
    ToolbarModule,
    ButtonModule,
    DialogModule,
    GruposTableComponent,
    GrupoFormComponent,
    GrupoEntidadesDialogComponent,
    GrupoUsuariosDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p-panel header="Grupos">
      <app-grupo-entidades-dialog [grupo]="grupoEntidades()" (closed)="grupoEntidades.set(null)" />
      <app-grupo-usuarios-dialog [grupo]="grupoUsuarios()" (closed)="grupoUsuarios.set(null)" />

      <p-toolbar>
        <p-button label="Nuevo" icon="pi pi-plus" (onClick)="nuevo()" />
      </p-toolbar>

      <app-grupos-table
        (edit)="editar($event)"
        (remove)="eliminar($event)"
        (manageEntities)="grupoEntidades.set($event)"
        (manageUsers)="grupoUsuarios.set($event)"
      />

      <p-dialog
        header="Grupo"
        [visible]="displayModal()"
        [modal]="true"
        [style]="{ width: '35rem' }"
        [closable]="false"
      >
        @if (displayModal()) {
          <app-grupo-form [idGrupo]="idGrupo()" (closed)="cerrarModal()" />
        }
      </p-dialog>
    </p-panel>
  `,
})
export class GruposPageComponent {
  private readonly service = inject(GruposService);
  private readonly notifications = inject(NotificationService);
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

  protected eliminar(id: number): void {
    this.service.eliminar(id).subscribe({
      next: () => this.table().loadData(),
      error: (err) =>
        this.notifications.error('Error', errorDetail(err, 'No se pudo eliminar el grupo')),
    });
  }
}
