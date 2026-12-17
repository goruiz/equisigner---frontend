import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PermissionsService } from '../../core/permissions/permissions.service';

/**
 * Contenedor de rutas solo para administradores. Consulta los permisos al entrar y muestra el
 * contenido hijo únicamente si el usuario es "Administrador"; si no, el mensaje de acceso
 * restringido (misma conducta que las vistas originales). No monta el hijo antes de saberlo,
 * de modo que no se lanzan peticiones de datos para usuarios sin permiso.
 */
@Component({
  selector: 'app-admin-area',
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loaded()) {
      @if (isAdmin()) {
        <router-outlet />
      } @else {
        <div class="access-denied" role="alert">
          Necesita ser un administrador para usar esta vista
        </div>
      }
    }
  `,
  styles: `
    .access-denied {
      display: flex;
      justify-content: center;
      align-items: center;
      height: 70vh;
      font-size: 2rem;
      font-weight: bold;
      color: #b00020;
      text-align: center;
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
