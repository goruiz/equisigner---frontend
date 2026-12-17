import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { PanelModule } from 'primeng/panel';
import { ToolbarModule } from 'primeng/toolbar';
import { errorDetail } from '../../../core/api/api-error';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { UsuarioFormComponent } from '../components/usuario-form.component';
import { UsuariosTableComponent } from '../components/usuarios-table.component';
import { UsuariosEntidadService } from '../services/usuarios-entidad.service';

/** Pantalla "Usuarios Entidad" (solo administradores: ver `AdminAreaComponent`). */
@Component({
  selector: 'app-usuarios-entidad-page',
  imports: [
    PanelModule,
    ToolbarModule,
    ButtonModule,
    DialogModule,
    UsuariosTableComponent,
    UsuarioFormComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p-panel header="Usuarios Entidad">
      <p-toolbar>
        <p-button label="Nuevo" icon="pi pi-plus" (onClick)="nuevo()" />
      </p-toolbar>

      <app-usuarios-table (edit)="editar($event)" (remove)="eliminar($event)" />

      <p-dialog
        header="Usuario"
        [visible]="displayModal()"
        [modal]="true"
        [style]="{ width: '40rem' }"
        [closable]="false"
      >
        @if (displayModal()) {
          <app-usuario-form [idUsuario]="idUsuario()" (closed)="cerrarModal()" />
        }
      </p-dialog>
    </p-panel>
  `,
})
export class UsuariosEntidadPageComponent {
  private readonly service = inject(UsuariosEntidadService);
  private readonly notifications = inject(NotificationService);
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

  protected eliminar(id: number): void {
    this.service.eliminar(id).subscribe({
      next: () => this.table().loadData(),
      error: (err) =>
        this.notifications.error('Error', errorDetail(err, 'No se pudo eliminar el usuario')),
    });
  }
}
