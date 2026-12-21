import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ToastModule } from 'primeng/toast';
import { TOAST_KEY } from '../shared/notifications/notification.service';

interface NavItem {
  label: string;
  icon: string;
  path: string;
}

/** Shell mínimo: barra superior con navegación entre las pantallas y el toast global. */
@Component({
  selector: 'app-shell',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, ToastModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent {
  protected readonly toastKey = TOAST_KEY;

  protected readonly navItems: readonly NavItem[] = [
    {
      label: 'Consulta de Solicitudes',
      icon: 'pi pi-search',
      path: '/visualizador-solicitudes-equisigner',
    },
    { label: 'Nueva solicitud', icon: 'pi pi-file-edit', path: '/nueva-solicitud-equisigner' },
    {
      label: 'Usuarios Entidad',
      icon: 'pi pi-id-card',
      path: '/gestion-usuarios-entidad-equisigner',
    },
    { label: 'Grupos', icon: 'pi pi-sitemap', path: '/gestion-grupos-equisigner' },
  ];
}
