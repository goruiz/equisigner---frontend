# Funcionalidades migradas

Origen: módulos Equisigner del Portal Interno (solo lectura). Esta aplicación es independiente: no referencia al
portal, a `sso-conector`, a su módulo de autenticación ni a sus URLs.

## Pantallas

| Pantalla | Ruta | Contenido migrado |
|---|---|---|
| Consulta de Solicitudes | `/visualizador-solicitudes-equisigner` | Caja de filtros (Solicitud ID, Identificación, rango de fechas `dd/mm/yy`, Estado, Entidad con búsqueda; botones Buscar y Limpiar), tabla lazy (ID, Identificación, Email, Entidad, Estado, Fecha Ingreso, Acciones) con paginador 10/20/50 y botón Descargar |
| Usuarios Entidad | `/gestion-usuarios-entidad-equisigner` | Tabla lazy con filtros por columna (Nombres, Apellidos, Email, Estado), indicador "Mostrando x a y de z registros", Permiso, editar y eliminar; botón Nuevo; diálogo con formulario (Nombres, Apellidos, Email, Permiso, Estado) |
| Grupos | `/gestion-grupos-equisigner` | Tabla lazy con filtros (Nombre, Estado), acciones Gestionar entidades / usuarios, Editar, Eliminar; botón Nuevo; diálogo de formulario (Nombre, Estado); diálogos "Entidades del grupo" y "Usuarios del grupo" (selector de no asignados + Agregar, tabla con búsqueda global, filtro de estado, etiqueta Activo/Inactivo e interruptor de asignación) |

Comportamientos conservados: textos y toasts (`Filtros aplicados`, `Filtros limpiados`, `Sin resultados`,
`Acceso restringido`, `Sesión inválida`, `Sin permisos`, `Error de permisos`, `Sin documentos`, `Formulario inválido`,
`Sin cambios`, `Éxito`, etc.), validaciones (Nombres/Apellidos/Email/Permiso obligatorios y email válido en usuarios;
Nombre obligatorio en grupos), actualización de usuarios solo con campos modificados (y aviso "Sin cambios"),
descarga de uno o varios PDF desde base64 (`Solicitud_<id>.pdf` / `Solicitud_<id>_<n>.pdf`), permisos
(administrador ve todo; no administrador solo consulta solicitudes con `UsuarioEntidadId`/`UsuarioEntidadEmail`;
Usuarios Entidad y Grupos exigen "Administrador" con el mensaje original) y rutas originales. El contrato de la API
se mantiene tal cual (ver `CONTRATO_API.md`).

## Diálogo de detalle de solicitud (módulo de notificaciones)

En el portal, `solicitud-equisigner-dialog-component` no pertenece al módulo Equisigner: lo abre la tabla de *eventos
de notificaciones* (otra API, `api_notificaciones_middleware`) con el botón "Estado Solicitud", pasando el GUID
(`parametros['IDFIRMA']`) y los parámetros del evento (AGENTE, NOMBRES, POLIZA, ENDOSO, RAMO). Esa lista de eventos
no es Equisigner y no se migró.

Decisión: el diálogo y su servicio **sí se migraron** como pieza reutilizable de `features/solicitudes`, sin añadir
funcionalidad nueva a las pantallas:

- `SolicitudDetalleDialogComponent`: mismo contenido y textos (bloque "Información del Mensaje" si hay parámetros;
  estados "Cargando...", error "Solicitud no encontrada" / "Error al consultar la solicitud" / "GUID no recibido";
  bloque "Información de la Solicitud" con Estado, Entidad, Fecha Ingreso y URL Firma).
- `SolicitudDetalleDialogService.abrir(guid, parametros?)`: abre el diálogo (PrimeNG `DialogService`, cabecera
  "Detalle de Solicitud: <guid>", ancho 50 %). Es el punto de entrada para quien conozca el GUID.
- `SolicitudesService.getByGuid()` consume `GET Solicitud/Buscar/Unico/Guid`, documentado en el contrato.

Esta aplicación no tiene una lista de eventos de notificación, por lo que **ninguna pantalla actual abre el
diálogo**; está cubierto por pruebas unitarias y queda listo para integrarse cuando exista un origen del GUID. No se
inventó un acceso nuevo desde la tabla de solicitudes.

## Cambios respecto al origen (mejoras y correcciones)

- Lógica de permisos centralizada en `PermissionsService` y `AdminAreaComponent` (antes duplicada en 3 componentes).
- Sin token ni interceptor de sesión; usuario actual mediante `CurrentUserService` (ver limitaciones).
- La pantalla de solicitudes ya no muestra el aviso espurio "Acceso restringido" que el origen disparaba en la carga
  inicial antes de conocer los permisos: la primera consulta espera a que el acceso esté resuelto.
- Errores que en el origen eran silenciosos ahora se notifican con un toast de error: eliminar usuario/grupo, agregar o
  quitar entidades/usuarios de un grupo (tras el error se recarga el listado para que los interruptores reflejen el
  estado real), cargar tablas, catálogos de estados/entidades y listas de los diálogos. Las operaciones con éxito
  siguen sin toast, como en el origen.
- Se eliminó el ordenamiento visual (iconos de orden) de las tablas de usuarios y grupos: el origen no enviaba
  `sortField`/`sortOrder` al backend, por lo que nunca ordenaba. Los filtros por columna sí funcionan.
- Al abrir un formulario de usuario nuevo, "Estado" arranca en Activo (el origen lo dejaba en `null` tras el primer
  `reset()`, enviando `estaActivo: null` salvo que se tocara el interruptor).
- Los filtros de estado "limpiados" (valor `null`) no se envían en la tabla de grupos (el origen enviaba
  `estaActivo: null`).
- El selector de usuarios del diálogo de grupo filtra por `nombreCompleto,email` (el origen usaba un campo `username`
  inexistente).
- Se descartó código muerto del origen: `refresh()/reload()` de la tabla de solicitudes (sin botón que lo invocara),
  `applyFilter`, `initUserLogged` y otros.
- Se eliminaron los `any`: todo el transporte está tipado con los contratos de la API.
- Eliminar un usuario o grupo sigue sin pedir confirmación (como en el origen); se recomienda añadirla en una
  iteración futura si el negocio lo requiere.

## Limitaciones

- **Sin autenticación/SSO**: cualquier persona que abra la aplicación actúa como el usuario configurado
  (`currentUserEmail` o `localStorage['userLogged']`). El backend no recibe credenciales. La seguridad real (token,
  expiración de sesión) debe integrarse más adelante en `CurrentUserService` y en un interceptor.
- Las restricciones de visibilidad se aplican en el frontend (UX) y mediante los filtros de seguridad enviados al
  backend; el backend debe volver a validarlas.
- El menú del portal (Sakai) y su layout no se migraron: la navegación es un shell mínimo propio.
- Verificado con pruebas de componente/servicio y un servidor mock; no se ha probado contra el backend real (en
  construcción).
