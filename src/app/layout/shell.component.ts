import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';
import { PermissionsService } from '../core/permissions/permissions.service';
import { CurrentUserService } from '../core/user/current-user.service';
import { TOAST_KEY } from '../shared/notifications/notification.service';

interface NavItem {
  label: string;
  icon: string;
  path: string;
}

interface NavGroup {
  label: string;
  items: readonly NavItem[];
  /** Solo se ofrece a administradores. */
  admin?: boolean;
}

/**
 * Shell: barra lateral (en móvil, barra superior + navegación inferior) con la marca, la navegación por
 * secciones, el usuario actual y el toast/confirmación globales.
 */
@Component({
  selector: 'app-shell',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, ToastModule, ConfirmDialogModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent implements OnInit {
  private readonly permissions = inject(PermissionsService);
  private readonly currentUser = inject(CurrentUserService);

  protected readonly toastKey = TOAST_KEY;
  protected readonly email = this.currentUser.email;
  protected readonly inicial = (this.email.trim()[0] ?? '?').toUpperCase();

  /** `null` mientras se consultan los permisos: hasta saberlo no se oculta nada. */
  private readonly esAdmin = signal<boolean | null>(null);

  protected readonly rol = computed(() => {
    const admin = this.esAdmin();
    return admin === null ? '' : admin ? 'Administrador' : 'Visualizador';
  });

  private readonly todos: readonly NavGroup[] = [
    {
      label: 'Solicitudes',
      items: [
        {
          label: 'Consulta de Solicitudes',
          icon: 'pi pi-search',
          path: '/visualizador-solicitudes-equisigner',
        },
        { label: 'Nueva solicitud', icon: 'pi pi-file-edit', path: '/nueva-solicitud-equisigner' },
      ],
    },
    {
      label: 'Administración',
      admin: true,
      items: [
        {
          label: 'Usuarios Entidad',
          icon: 'pi pi-id-card',
          path: '/gestion-usuarios-entidad-equisigner',
        },
        { label: 'Grupos', icon: 'pi pi-sitemap', path: '/gestion-grupos-equisigner' },
      ],
    },
  ];

  protected readonly grupos = computed(() =>
    this.esAdmin() === false ? this.todos.filter((g) => !g.admin) : this.todos,
  );

  ngOnInit(): void {
    this.permissions.resolveAccess().subscribe((access) => this.esAdmin.set(access.isAdmin));
  }
}
