import { Routes } from '@angular/router';
import { ShellComponent } from './layout/shell.component';

/** Rutas conservadas del portal de origen para mantener las URL existentes. */
export const routes: Routes = [
  // Página pública de firma: fuera del shell de administración y sin verificación de permisos.
  {
    path: 'firmar/:guid',
    title: 'Firmar documento | Equisigner',
    loadChildren: () => import('./features/firma/firma.routes').then((m) => m.FIRMA_ROUTES),
  },
  {
    path: '',
    component: ShellComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'visualizador-solicitudes-equisigner' },
      {
        path: 'visualizador-solicitudes-equisigner',
        title: 'Consulta de Solicitudes | Equisigner',
        loadChildren: () =>
          import('./features/solicitudes/solicitudes.routes').then((m) => m.SOLICITUDES_ROUTES),
      },
      {
        path: 'nueva-solicitud-equisigner',
        title: 'Nueva solicitud | Equisigner',
        loadChildren: () =>
          import('./features/nueva-solicitud/nueva-solicitud.routes').then(
            (m) => m.NUEVA_SOLICITUD_ROUTES,
          ),
      },
      {
        path: 'gestion-usuarios-entidad-equisigner',
        title: 'Usuarios Entidad | Equisigner',
        loadChildren: () =>
          import('./features/usuarios-entidad/usuarios-entidad.routes').then(
            (m) => m.USUARIOS_ENTIDAD_ROUTES,
          ),
      },
      {
        path: 'gestion-grupos-equisigner',
        title: 'Grupos | Equisigner',
        loadChildren: () => import('./features/grupos/grupos.routes').then((m) => m.GRUPOS_ROUTES),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
