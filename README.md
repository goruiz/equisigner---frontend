# Equisigner - Frontend

Aplicación Angular 21 independiente para consultar solicitudes de firma electrónica (Equisigner) y gestionar
usuarios con permiso de visualización y grupos de entidades. Usa PrimeNG 21 (tema Aura personalizado; ver [docs/SISTEMA_DE_DISENO.md](docs/SISTEMA_DE_DISENO.md)), standalone
components, signals y detección de cambios `OnPush` (sin zone.js).

Documentación:

- [Estado vivo del proyecto](<../equisigner - Backend/docs/ESTADO_PROYECTO.md>): en qué punto estamos (leer primero).
- [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md): estructura y decisiones técnicas.
- [`docs/CONTRATO_API.md`](docs/CONTRATO_API.md): contrato exacto de la API que consume el frontend.
- [`docs/FUNCIONALIDADES_MIGRADAS.md`](docs/FUNCIONALIDADES_MIGRADAS.md): qué se migró, decisiones y limitaciones.
- [`docs/PAGINA_FIRMA.md`](docs/PAGINA_FIRMA.md): página pública de firma `/firmar/:guid` (flujo, estados, endpoints, decisiones).

## Requisitos

- Node.js 20.19+ (probado con Node 26) y npm 11.
- El backend `equisigner - Backend` en ejecución (o cualquier servidor que cumpla `docs/CONTRATO_API.md`).

## Instalación

```bash
npm install
```

## Configuración de entornos

La configuración vive en `src/environments/` y es tipada por `environment.model.ts`:

| Archivo | Se usa en | `apiBaseUrl` |
|---|---|---|
| `environment.ts` | `ng serve` por defecto y pruebas | `https://localhost:7164/Gestion` |
| `environment.development.ts` | `--configuration development` | `https://localhost:7164/Gestion` |
| `environment.qa.ts` | `--configuration qa` | `https://api-qa.equisigner.example/Gestion` (placeholder) |
| `environment.production.ts` | `--configuration production` (por defecto en `build`) | `https://api.equisigner.example/Gestion` (placeholder) |

- `apiNativaBaseUrl` (p. ej. `https://localhost:7164/api/equisigner`) es la URL de la API nativa que usa la página pública de firma (`NativeApiClient`).
- `apiBaseUrl` incluye el prefijo `/Gestion` y no lleva barra final. Es el **único** lugar donde se define la URL de la API.
- El valor de desarrollo coincide con el perfil `https` de `equisigner - Backend/Properties/launchSettings.json`
  (`https://localhost:7164`; el perfil `http` usa `http://localhost:5264`). Si el backend cambia de puerto, edite
  solo `environment.ts` y `environment.development.ts`. Con certificado de desarrollo .NET, confíe en él con
  `dotnet dev-certs https --trust`.
- Reemplace los placeholders `*.equisigner.example` de QA y producción por las URLs reales.
- `currentUserEmail`: email del usuario actual mientras no exista SSO (ver más abajo). En local es
  `admin@equisigner.example`; debe ser un usuario existente en el backend (con permiso "Administrador" para ver
  las pantallas de gestión).

### Usuario actual (sin autenticación)

No hay login. El email del usuario se toma, en orden, de `CurrentUserService.setUser()`, de la clave
`userLogged` de `localStorage` (JSON `{"email":"..."}`) o de `environment.currentUserEmail`. Para probar con otro
usuario en el navegador:

```js
localStorage.setItem('userLogged', JSON.stringify({ email: 'otro@dominio.com' }));
```

## Ejecución

```bash
npm start                      # http://localhost:4200 (configuración development)
npm run start:qa               # contra la URL de QA
npx ng serve --port 4300       # otro puerto
```

Rutas: `/visualizador-solicitudes-equisigner` (inicio), `/gestion-usuarios-entidad-equisigner`, `/gestion-grupos-equisigner`.
Ruta pública (sin shell ni permisos): `/firmar/:guid`, la que abre el firmante desde el correo.

## Build

```bash
npm run build        # producción -> dist/equisigner
npm run build:qa     # QA
npm run watch        # desarrollo con recompilación
```

Presupuestos (`angular.json`): bundle inicial 800 kB (aviso) / 1,5 MB (error); estilos por componente 4 kB / 8 kB.

## Pruebas

```bash
npm test -- --watch=false   # Vitest (ng test, builder @angular/build:unit-test)
```

Hay 130 pruebas: servicios HTTP (`HttpTestingController`: URL, método, cuerpo y parámetros), permisos y usuario
actual, descarga de PDF base64, filtros, tablas, formularios (validaciones) y diálogos. Los helpers de prueba están
en `src/testing/`.

## Estructura

```
src/app/
  core/        configuración, cliente API, errores/interceptor, usuario actual, permisos, tema
  shared/      modelos de la API, notificaciones (toast), descarga de PDF, utilidades de tabla, UI común
  layout/      shell con navegación y toast global
  features/    solicitudes/ usuarios-entidad/ grupos/  (models, services, components, pages, routes)
src/environments/   configuración por entorno
src/testing/        utilidades de prueba
```
