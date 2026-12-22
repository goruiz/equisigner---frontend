import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { AccessProfile } from '../../../core/permissions/permissions.models';
import { PermissionsService } from '../../../core/permissions/permissions.service';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { PageHeaderComponent } from '../../../shared/ui/page-header.component';
import { SolicitudesFilterBoxComponent } from '../components/solicitudes-filter-box.component';
import { SolicitudesTableComponent } from '../components/solicitudes-table.component';
import { SolicitudFiltros } from '../models/solicitud.models';

/** Pantalla "Consulta de Solicitudes": filtros + tabla paginada con control de acceso. */
@Component({
  selector: 'app-solicitudes-page',
  imports: [
    RouterLink,
    ButtonModule,
    PageHeaderComponent,
    SolicitudesFilterBoxComponent,
    SolicitudesTableComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <app-page-header
        title="Consulta de Solicitudes"
        subtitle="Busque solicitudes de firma, revise su estado y descargue los documentos."
        icon="pi pi-search"
      >
        <p-button
          label="Nueva solicitud"
          icon="pi pi-plus"
          routerLink="/nueva-solicitud-equisigner"
        />
      </app-page-header>

      <section class="card card--pad" aria-label="Filtros de búsqueda">
        <app-solicitudes-filter-box
          (aplicarFiltros)="onAplicarFiltros($event)"
          (limpiarFiltros)="onLimpiarFiltros()"
        />
      </section>

      <section class="card card--flush" aria-label="Resultados">
        <app-solicitudes-table [filtros]="filtros()" [access]="access()" />
      </section>
    </div>
  `,
})
export class SolicitudesPageComponent implements OnInit {
  private readonly permissions = inject(PermissionsService);
  private readonly notifications = inject(NotificationService);

  protected readonly filtros = signal<SolicitudFiltros>({});
  protected readonly access = signal<AccessProfile | null>(null);

  ngOnInit(): void {
    this.permissions.resolveAccess().subscribe((access) => {
      this.notificarAcceso(access);
      this.access.set(access);
    });
  }

  protected onAplicarFiltros(filtros: SolicitudFiltros): void {
    this.notifications.info('Filtros aplicados', 'Los filtros se aplicaron correctamente');
    this.filtros.set(filtros);
  }

  protected onLimpiarFiltros(): void {
    this.notifications.info('Filtros limpiados', 'Se eliminaron todos los filtros');
    this.filtros.set({});
  }

  private notificarAcceso(access: AccessProfile): void {
    switch (access.status) {
      case 'sin-sesion':
        this.notifications.warn('Sesión inválida', 'No se encontró información del usuario');
        break;
      case 'sin-permisos':
        this.notifications.warn('Sin permisos', 'El usuario no tiene permisos asignados');
        break;
      case 'error':
        this.notifications.error('Error de permisos', 'No se pudo validar el acceso del usuario');
        break;
      case 'autorizado':
        break;
    }
  }
}
