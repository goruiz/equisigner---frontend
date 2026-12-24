# Arquitectura

## Visión general

SPA Angular 21 sin zone.js (change detection por signals/eventos), con componentes standalone y rutas
con carga diferida. UI con PrimeNG 21 y tema Aura (`@primeuix/themes`) con la paleta verde corporativa del portal
de origen. Los estilos están centralizados en un sistema de diseño (tokens + clases reutilizables, ver
[`SISTEMA_DE_DISENO.md`](SISTEMA_DE_DISENO.md)); no hay librería de utilidades CSS.

```
src/app
├── app.ts / app.config.ts / app.routes.ts
├── core/
│   ├── config/app-config.ts          APP_CONFIG: entorno activo inyectable
│   ├── api/api-client.ts             ApiClient (apiBaseUrl, /Gestion) y NativeApiClient (apiNativaBaseUrl, /api/equisigner)
│   ├── api/api-error.ts              ApiError, toApiError, errorDetail
│   ├── interceptors/error.interceptor.ts   normaliza errores HTTP a ApiError
│   ├── user/current-user.service.ts  usuario actual (punto de integración SSO)
│   ├── permissions/                  PermissionsService + modelos (admin / filtros de seguridad)
│   └── theme/equisigner.preset.ts    preset Aura con la paleta corporativa (fuente de verdad junto a `src/styles/_tokens.scss`)
├── shared/
│   ├── models/api.models.ts          ApiResponse, PagedData, Catalogo
│   ├── notifications/notification.service.ts   toast único (clave 'alert', 5 s)
│   ├── files/pdf-download.ts         base64 -> Blob -> descarga
│   ├── utils/table.utils.ts          opciones de estado, página lazy, valor de filtro
│   └── ui/                           PageHeader, EmptyState, EstadoTag, SolicitudEstadoTag, FieldError, AdminArea
├── layout/shell.component.*          barra lateral (móvil: barra superior + navegación inferior), <p-toast>, <router-outlet>
└── features/
    ├── solicitudes/      models, services, components, pages, solicitudes.routes.ts
    ├── usuarios-entidad/ models, services, components, pages, usuarios-entidad.routes.ts
    └── grupos/           models, services, components, pages, grupos.routes.ts
    └── firma/            página pública /firmar/:guid (fuera del shell, sin permisos): models, services (store), components, pages — ver docs/PAGINA_FIRMA.md
```

## Decisiones principales

### Configuración y cliente API
- `Environment` (tipado) define `apiBaseUrl` (incluye `/Gestion`), `apiNativaBaseUrl` (`/api/equisigner`), `currentUserEmail`, `production` y `name`.
  `angular.json` usa `fileReplacements` para `development`, `qa` y `production`; `environment.ts` es la base.
- `ApiClient` es el único que construye URLs; los servicios de cada feature declaran rutas relativas
  (`'Grupo/GetByFilters'`) con tipos del contrato. Admite `DELETE` con cuerpo (`Quitar*`).
- Se sustituyó la combinación `protocol_api` + `backend_api_url` del portal por una sola URL base.

### Errores
- `errorInterceptor` convierte todo error HTTP en `ApiError` (estado + mensaje del servidor si existe, tomado de
  `message` o `mensaje`). `errorDetail(err, respaldo)` devuelve el mensaje del servidor o el texto por defecto de
  cada pantalla. (El interceptor del portal reintentaba la petición y abría un modal de sesión; no aplica sin SSO.)
- Todas las notificaciones pasan por `NotificationService` (un toast a la vez, `life` 5000 ms, `key: 'alert'`),
  con un único `<p-toast>` en el shell.

### Usuario actual y permisos
- `CurrentUserService` es la única fuente de identidad: `setUser()` > `localStorage['userLogged']` >
  `environment.currentUserEmail`. **Punto de integración SSO**: al autenticar, llamar a `setUser()` (o escribir
  `userLogged`); ningún otro código cambia.
- `PermissionsService.resolveAccess()` encapsula toda la lógica que estaba repetida en tres componentes:
  consulta `ObtenerPermisosByEmail`; `codigo === 200` + `permiso.descripcion === 'Administrador'` => admin; otro
  permiso => filtros de seguridad `UsuarioEntidadId` / `UsuarioEntidadEmail`; sin email, sin permisos o error se
  reflejan en `status` (`sin-sesion`, `sin-permisos`, `error`, `autorizado`). Nunca lanza.
- `AdminAreaComponent` envuelve las rutas de Usuarios Entidad y Grupos: resuelve el acceso antes de montar el
  contenido (no se lanzan peticiones de datos para quien no es admin) y, si no lo es, muestra el mensaje
  "Necesita ser un administrador para usar esta vista", exactamente como las vistas originales (no redirige).
  Se eligió un componente contenedor en lugar de un `CanActivateFn` para conservar ese comportamiento.
- `SolicitudesPageComponent` usa el mismo servicio y traduce `status` a los mismos toasts del original.

### Componentes
- Todos `standalone` + `OnPush`; estado con `signal`, entradas/salidas con `input()`/`output()`, consultas con
  `viewChild()`. Formularios reactivos tipados (`FormGroup` con `nonNullable`).
- Las tablas paginadas lazy (solicitudes, usuarios, grupos) usan un contador de petición para descartar
  respuestas obsoletas y estado `loading` uniforme (`p-table [loading]`).
- Los diálogos de grupo (entidades y usuarios) reciben el grupo por `input` en lugar de abrirse con `ViewChild`;
  son visibles mientras el grupo no sea `null`.
- Los formularios de usuario y grupo se montan solo al abrir el diálogo (`@if`), de modo que no hay peticiones
  (p. ej. catálogo de permisos) hasta que se necesitan.
- Rutas conservan los paths del portal (`visualizador-solicitudes-equisigner`, `gestion-usuarios-entidad-equisigner`,
  `gestion-grupos-equisigner`) y se cargan de forma diferida.

### Estilos
El origen usaba primeflex + tailwind 3 + el tema Sakai. Ahora: `primeicons`, tipografía Inter autoalojada, el preset
Aura con la paleta corporativa y `src/styles/` (tokens CSS `--eq-*`, base, layout y biblioteca de componentes BEM).
Los componentes no definen colores ni tamaños propios: consumen los tokens. Guía completa en
[`SISTEMA_DE_DISENO.md`](SISTEMA_DE_DISENO.md).

### Pruebas
Vitest vía `ng test`. `src/testing/test-providers.ts` ofrece un entorno de prueba (`TEST_API_URL`), HTTP simulado,
PrimeNG sin tema y un `localStorage` en memoria (Node + jsdom no siempre exponen uno funcional).

## Extensión
Para una nueva pantalla: crear `features/<nombre>/{models,services,components,pages}` + `<nombre>.routes.ts`, usar
`ApiClient` en el servicio, `NotificationService` para avisos y registrar la ruta lazy en `app.routes.ts` (y un
enlace en `layout/shell.component.ts`). Para restringirla a administradores, anidarla bajo `AdminAreaComponent`.
