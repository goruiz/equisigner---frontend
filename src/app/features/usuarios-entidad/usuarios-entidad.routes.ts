import { Routes } from '@angular/router';
import { AdminAreaComponent } from '../../shared/ui/admin-area.component';

export const USUARIOS_ENTIDAD_ROUTES: Routes = [
  {
    path: '',
    component: AdminAreaComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/usuarios-entidad-page.component').then(
            (m) => m.UsuariosEntidadPageComponent,
          ),
      },
    ],
  },
];
