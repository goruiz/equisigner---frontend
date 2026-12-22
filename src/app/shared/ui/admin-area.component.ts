import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { PermissionsService } from '../../core/permissions/permissions.service';
import { EmptyStateComponent } from './empty-state.component';

/**
 * Contenedor de rutas solo para administradores. Consulta los permisos al entrar y muestra el
 * contenido hijo únicamente si el usuario es "Administrador"; si no, el mensaje de acceso
 * restringido (misma conducta que las vistas originales). No monta el hijo antes de saberlo,
 * de modo que no se lanzan peticiones de datos para usuarios sin permiso.
 */
@Component({
  selector: 'app-admin-area',
  imports: [RouterOutlet, RouterLink, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loaded()) {
      @if (isAdmin()) {
        <router-outlet />
      } @else {
        <div class="card card--pad page" role="alert">
          <app-empty-state
            icon="pi pi-lock"
            title="Necesita ser un administrador para usar esta vista"
            text="Su usuario no tiene permisos de administración. Si cree que es un error, solicite el acceso a un administrador."
          >
            <a class="back-link" routerLink="/visualizador-solicitudes-equisigner">
              <i class="pi pi-arrow-left"></i> Volver a Consulta de Solicitudes
            </a>
          </app-empty-state>
        </div>
      }
    }
  `,
  styles: `
    .back-link {
      margin-top: 0.75rem;
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      font-weight: 600;
      color: var(--p-primary-color);
      text-decoration: none;
    }
    .back-link:hover {
      text-decoration: underline;
    }
  `,
})
export class AdminAreaComponent implements OnInit {
  private readonly permissions = inject(PermissionsService);

  protected readonly loaded = signal(false);
  protected readonly isAdmin = signal(false);

  ngOnInit(): void {
    this.permissions.resolveAccess().subscribe((access) => {
      this.isAdmin.set(access.isAdmin);
      this.loaded.set(true);
    });
  }
}
