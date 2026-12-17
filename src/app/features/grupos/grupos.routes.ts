import { Routes } from '@angular/router';
import { AdminAreaComponent } from '../../shared/ui/admin-area.component';

export const GRUPOS_ROUTES: Routes = [
  {
    path: '',
    component: AdminAreaComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/grupos-page.component').then((m) => m.GruposPageComponent),
      },
    ],
  },
];
