# Contrato de la API consumida por el frontend

Este documento describe, de forma exacta, lo que el frontend de Equisigner envía y espera de la API
(`equisigner - Backend`). Fue obtenido leyendo el código de las pantallas migradas; el backend debe
alinearse con él. Los tipos TypeScript equivalentes están en:

- `src/app/shared/models/api.models.ts` (envoltura, paginación, catálogo)
- `src/app/core/permissions/permissions.models.ts`
- `src/app/features/solicitudes/models/solicitud.models.ts`
- `src/app/features/grupos/models/grupo.models.ts`
- `src/app/features/usuarios-entidad/models/usuario-entidad.models.ts`

## 1. Convenciones generales

- **URL base**: `{protocolo}://{host}[:{puerto}]/Gestion` (se configura en `apiBaseUrl`, ver README). Todas
  las rutas de este documento son relativas a esa base. Ej.: `https://localhost:7164/Gestion/Estado/Buscar`.
- **Formato**: JSON (`Content-Type: application/json`) en cuerpos de petición y respuesta. Los nombres de
  propiedades van en **camelCase** salvo los filtros de seguridad `UsuarioEntidadId` / `UsuarioEntidadEmail`
  (PascalCase, tal cual los enviaba el portal de origen).
- **Autenticación**: el frontend no envía ninguna cabecera de autorización (no hay SSO por ahora). El
  usuario actual solo viaja como parámetro `email` en `UsuarioEntidad/ObtenerPermisosByEmail` y como
  filtros de seguridad en `Solicitud/GetByFilters`.
- **CORS**: el frontend se sirve desde otro origen (p. ej. `http://localhost:4200`); el backend debe
  permitir ese origen y los métodos GET, POST, PUT y DELETE (incluida la cabecera `Content-Type`).
- **Envoltura estándar** de respuestas:

  ```json
  { "datos": <T>, "codigo": 200, "mensaje": "texto" }
  ```

  `codigo` es un entero que replica el resultado (200 = correcto). **Excepción**: `Documento/Descargar`
  devuelve un arreglo JSON simple, sin envoltura (ver 3.7).
- **Identificadores de catálogo**: `estadoId`, `entidadId`, `tipoId` (y los `id` de estado, entidad y tipo) son **Guid** (cadena). Los catálogos usan la propiedad `descripcion`. Los ids de usuario, grupo y permiso son enteros.
- **Paginación**: los endpoints `GetByFilters` reciben `page` (base 1) y `pageSize` en el cuerpo y
  devuelven:

  ```json
  { "datos": { "total": 25, "page": 1, "pageSize": 10, "data": [ ... ] }, "codigo": 200, "mensaje": "" }
  ```

  Si `total` llega `null`, el frontend usa `data.length` como total. Los tamaños de página que ofrece la
  UI son 10, 20 y 50.
- **Errores**: ante cualquier respuesta no 2xx el frontend busca un texto en el cuerpo, en este orden:
  `message`, `mensaje` (o el cuerpo si es una cadena corta que no sea HTML). Si existe, lo muestra en el
  toast; si no, usa un mensaje por defecto de la pantalla. Se recomienda devolver `{ "mensaje": "..." }`
  (o `{ "message": "..." }`) en los errores de validación/negocio.
- **Fechas**: `fechaInicio` / `fechaFin` se envían como ISO 8601 UTC (`Date.toISOString()`, p. ej.
  `2026-01-05T05:00:00.000Z`), correspondientes a las 00:00 locales del día elegido (el día final no
  incluye su jornada completa; el backend decide si el rango es inclusivo). `fechaIngreso` se muestra
  con el formato `short` de Angular (locale `en-US`) y se espera como cadena de fecha ISO.

## 2. Resumen de endpoints

| # | Método | Ruta | Uso |
|---|--------|------|-----|
| 1 | POST | `Solicitud/GetByFilters` | Consulta paginada de solicitudes |
| 2 | GET | `Solicitud/Buscar/Unico/Guid` | Detalle básico de una solicitud |
| 3 | GET | `Estado/Buscar` | Catálogo de estados |
| 4 | GET | `Entidad/Buscar` | Catálogo de entidades |
| 5 | GET | `Documento/Descargar` | PDFs (base64) de una solicitud |
| 6 | GET | `UsuarioEntidad/ObtenerPermisosByEmail` | Permiso del usuario actual |
| 7 | POST | `UsuarioEntidad/GetByFilters` | Listado paginado de usuarios |
| 8 | GET | `UsuarioEntidad/GetById` | Un usuario |
| 9 | POST | `UsuarioEntidad/Crear` | Crear usuario |
| 10 | PUT | `UsuarioEntidad/Actualizar` | Actualizar usuario (parcial) |
| 11 | DELETE | `UsuarioEntidad/Eliminar` | Eliminar usuario |
| 12 | GET | `UsuarioEntidad/PermisosVisualizacion` | Catálogo de permisos |
| 13 | GET | `UsuarioEntidad/BuscarPorGrupo` | Usuarios asignados a un grupo |
| 14 | GET | `UsuarioEntidad/BuscarNoAsignadosPorGrupo` | Usuarios no asignados a un grupo |
| 15 | POST | `Grupo/GetByFilters` | Listado paginado de grupos |
| 16 | GET | `Grupo/GetById` | Un grupo |
| 17 | POST | `Grupo/Crear` | Crear grupo |
| 18 | PUT | `Grupo/Actualizar` | Actualizar grupo |
| 19 | DELETE | `Grupo/Eliminar` | Eliminar grupo |
| 20 | POST | `Grupo/AgregarEntidad` | Asignar / activar entidad en grupo |
| 21 | DELETE | `Grupo/QuitarEntidad` | Quitar / desactivar entidad de grupo (con cuerpo) |
| 22 | POST | `Grupo/AgregarUsuario` | Asignar / activar usuario en grupo |
| 23 | DELETE | `Grupo/QuitarUsuario` | Quitar / desactivar usuario de grupo (con cuerpo) |
| 24 | GET | `Entidad/BuscarPorGrupo` | Entidades asignadas a un grupo |
| 25 | GET | `Entidad/BuscarNoAsignadasPorGrupo` | Entidades no asignadas a un grupo |

## 3. Solicitudes, catálogos y documentos

### 3.1 `POST Solicitud/GetByFilters`

Cuerpo (todas las claves salvo `page` y `pageSize` son opcionales y se **omiten** cuando están vacías):

```json
{
  "page": 1,
  "pageSize": 10,
  "identificacion": "0912345678",
  "solicitudId": "texto libre (GUID o parte)",
  "estadoId": "guid",
  "entidadId": "guid",
  "tipoId": "guid",
  "fechaInicio": "2026-01-05T05:00:00.000Z",
  "fechaFin": "2026-01-20T05:00:00.000Z",
  "UsuarioEntidadId": 7,
  "UsuarioEntidadEmail": "visor@dominio.com"
}
```

- `identificacion`, `solicitudId`: cadenas (la UI los recorta solo para decidir si están vacíos).
- `estadoId`, `entidadId`: ids de los catálogos 3 y 4. (`tipoId` está definido en el tipo de filtros
  pero la UI actual no lo envía.)
- `UsuarioEntidadId` y `UsuarioEntidadEmail` se envían **solo** para usuarios que **no** son
  administradores (los valores `usuarioId` y `email` devueltos por el endpoint 6); el backend debe usarlos
  para restringir el resultado a las entidades/grupos del usuario. Para administradores no se envían.

Respuesta: envoltura con `datos` paginado. Cada elemento de `data`:

```json
{
  "solicitudId": "guid",
  "solicitud": {
    "id": "guid", "codigo": "", "identificacion": "", "celular": "", "email": "",
    "usuario": "", "fechaIngreso": "2026-03-10T15:30:00", "fechaVigencia": "",
    "ingresoGestorDocumental": 0, "signUuid": "", "docId": "", "urlFirma": "",
    "motivoRechazo": "", "solicitudValida": 1,
    "estado":  { "id": "guid", "descripcion": "Firmado" },
    "entidad": { "id": "guid", "descripcion": "Entidad" },
    "tipo":    { "id": "guid", "descripcion": "..." },
    "detalles": [ { "id": "guid", "orden": 1, "email": "", "estado": { "id": "guid", "descripcion": "" } } ]
  }
}
```

`tipo` puede ser `null`. **Campos que la UI muestra** (columnas): `solicitudId` (ID), `solicitud.identificacion`,
`solicitud.email`, `solicitud.entidad.descripcion`, `solicitud.estado.descripcion`, `solicitud.fechaIngreso`.
`solicitudId` es además el `guid` que se envía a `Documento/Descargar`. `estado` y `entidad` no pueden ser
nulos (la plantilla los desreferencia). El resto de campos forman parte del contrato de transporte pero no se
usan en pantalla.

### 3.2 `GET Solicitud/Buscar/Unico/Guid?guid={guid}`

Parámetro de consulta: `guid` (cadena). Respuesta:

```json
{
  "datos": {
    "solicitudId": "guid",
    "solicitud": {
      "id": "guid",
      "estado":  { "id": "guid", "descripcion": "..." },
      "entidad": { "id": "guid", "descripcion": "..." },
      "email": "", "celular": "", "fechaIngreso": "", "urlFirma": "",
      "parametros": { "CLAVE": "valor" }
    }
  }
}
```

Campos usados por el diálogo de detalle: `datos.solicitud.id`, `.estado.descripcion`, `.entidad.descripcion`,
`.fechaIngreso` (se muestra tal cual) y `.urlFirma`. Si `datos` o `datos.solicitud` no existen, la UI muestra
"Solicitud no encontrada". (Este endpoint solo lo usa el diálogo de detalle, ver `FUNCIONALIDADES_MIGRADAS.md`.)

### 3.3 `GET Estado/Buscar` y 3.4 `GET Entidad/Buscar`

Sin parámetros. Respuesta: `{ "datos": [ { "id": "guid", "descripcion": "texto" } ], "codigo": 200, "mensaje": "" }`.
Se usan para llenar los selectores de la caja de filtros (etiqueta = `descripcion`, valor = `id`).

### 3.7 `GET Documento/Descargar?guid={guid}`

Parámetro `guid` = `solicitudId`. Respuesta: **arreglo JSON de cadenas base64, sin envoltura**:

```json
["JVBERi0xLjQK...", "JVBERi0xLjQK..."]
```

Cada cadena es un PDF; se acepta también con prefijo `data:application/pdf;base64,`. Un arreglo vacío se
interpreta como "sin documentos". Nombres de archivo generados por el frontend: `Solicitud_{id}.pdf` (un
documento) o `Solicitud_{id}_{n}.pdf` (varios, n desde 1).

## 4. Permisos del usuario actual

### 4.1 `GET UsuarioEntidad/ObtenerPermisosByEmail?email={email}`

Respuesta esperada:

```json
{
  "datos": {
    "usuarioId": 7,
    "email": "visor@dominio.com",
    "permiso": { "id": 2, "descripcion": "Visualizador" }
  },
  "codigo": 200,
  "mensaje": ""
}
```

Reglas del frontend (centralizadas en `PermissionsService`):

- `codigo !== 200` o `datos` nulo → "Sin permisos" (la pantalla de solicitudes avisa; las de gestión deniegan).
- `datos.permiso.descripcion === "Administrador"` (comparación exacta, sensible a mayúsculas) → administrador:
  ve todo y puede usar Usuarios Entidad y Grupos.
- Cualquier otro permiso → solo puede consultar solicitudes, con los filtros de seguridad (3.1).
- Error HTTP → se trata como sin acceso ("Error de permisos" / acceso denegado).

## 5. Usuarios con permiso de visualización (`UsuarioEntidad`)

Objeto `UsuarioEntidad` devuelto por el listado y por `GetById`:

```json
{
  "id": 1, "nombres": "Ana", "apellidos": "Paz", "email": "ana@dominio.com",
  "permisoVisualizacionId": 1,
  "permisoVisualizacion": { "id": 1, "descripcion": "Administrador" },
  "estaActivo": true
}
```

### 5.1 `POST UsuarioEntidad/GetByFilters`

Cuerpo: `{ "page": 1, "pageSize": 10, "nombres": "...", "apellidos": "...", "email": "...", "estaActivo": true }`.
Los filtros son opcionales: `nombres`, `apellidos`, `email` solo si no están vacíos (búsqueda por texto,
se asume "contiene"); `estaActivo` (booleano) solo si se eligió Activo/Inactivo. Respuesta: datos paginados
de `UsuarioEntidad` (columnas usadas: `nombres`, `apellidos`, `email`, `estaActivo`,
`permisoVisualizacion.descripcion`, `id`). No se envía ordenamiento.

### 5.2 `GET UsuarioEntidad/GetById?id={id}`

Respuesta: `{ "datos": <UsuarioEntidad>, ... }` (estructura plana; usa `nombres`, `apellidos`, `email`,
`permisoVisualizacionId`, `estaActivo`).

### 5.3 `POST UsuarioEntidad/Crear`

Cuerpo (todos obligatorios en la UI):

```json
{ "nombres": "Ana", "apellidos": "Paz", "email": "ana@dominio.com", "permisoVisualizacionId": 2, "estaActivo": true }
```

El resultado solo se evalúa por el estado HTTP (2xx = creado). En error, la UI muestra `message`/`mensaje`.

### 5.4 `PUT UsuarioEntidad/Actualizar`

Cuerpo **parcial**: `id` más solo los campos modificados por el usuario, por ejemplo
`{ "id": 9, "nombres": "Luisa", "estaActivo": true }`. El backend debe tratar las claves ausentes como "sin cambio".

### 5.5 `DELETE UsuarioEntidad/Eliminar?id={id}`

Parámetro de consulta `id`. Sin cuerpo. Resultado evaluado por estado HTTP.

### 5.6 `GET UsuarioEntidad/PermisosVisualizacion`

Respuesta: `{ "datos": [ { "id": 1, "descripcion": "Administrador" }, { "id": 2, "descripcion": "Visualizador" } ] }`
(alimenta el selector "Permiso"; etiqueta = `descripcion`, valor = `id`).

### 5.7 `GET UsuarioEntidad/BuscarPorGrupo?grupoId={id}`

Usuarios asignados al grupo. Respuesta `datos`:

```json
[ { "usuarioId": 11, "nombres": "Ana", "apellidos": "Paz", "email": "ana@dominio.com", "conexionActiva": true } ]
```

`conexionActiva` indica si la asignación al grupo está activa (interruptor de la UI). Nótese que aquí el id del
usuario se llama `usuarioId`.

### 5.8 `GET UsuarioEntidad/BuscarNoAsignadosPorGrupo?grupoId={id}`

Usuarios disponibles para asignar. Respuesta `datos`: `[ { "id": 21, "nombres": "Luis", "apellidos": "Mora", "email": "..." } ]`.
Aquí el id se llama `id` (es el valor que se envía como `entidadUsuarioId` al agregar). Si `datos` no es un
arreglo se interpreta como lista vacía.

## 6. Grupos (`Grupo`)

Objeto `Grupo`: `{ "id": 1, "nombreGrupo": "Corredores", "estaActivo": true }`.

### 6.1 `POST Grupo/GetByFilters`

Cuerpo: `{ "page": 1, "pageSize": 10, "nombreGrupo": "...", "estaActivo": false }` (filtros opcionales,
`nombreGrupo` solo si no está vacío; `estaActivo` solo si se eligió un estado). Respuesta: datos paginados de `Grupo`.

### 6.2 `GET Grupo/GetById?id={id}`

Respuesta: `{ "datos": { "grupo": { "id": 1, "nombreGrupo": "...", "estaActivo": true } } }`.
**Atención**: a diferencia de usuarios, el grupo viene anidado en `datos.grupo`.

### 6.3 `POST Grupo/Crear`

Cuerpo: `{ "nombreGrupo": "Corredores" }` (se crea activo; la UI no envía `estaActivo` al crear).

### 6.4 `PUT Grupo/Actualizar`

Cuerpo: `{ "id": 4, "nombreGrupo": "Nuevo nombre", "estaActivo": true }` (siempre los tres campos).

### 6.5 `DELETE Grupo/Eliminar?id={id}`

Parámetro de consulta `id`. Sin cuerpo.

### 6.6 `POST Grupo/AgregarEntidad` y 6.7 `DELETE Grupo/QuitarEntidad`

Cuerpo JSON en ambos (en `DELETE` el cuerpo viaja en la petición): `{ "grupoId": 1, "entidadId": "guid" }`.
`AgregarEntidad` se usa tanto para asignar una entidad nueva como para **reactivar** (interruptor ON) una ya
asignada; `QuitarEntidad` se usa al apagar el interruptor (la entidad sigue apareciendo en
`Entidad/BuscarPorGrupo` con `conexionActiva = false`).

### 6.8 `POST Grupo/AgregarUsuario` y 6.9 `DELETE Grupo/QuitarUsuario`

Cuerpo JSON: `{ "grupoId": 1, "entidadUsuarioId": 21 }`, con la misma semántica de alta/reactivación y baja
lógica que las entidades. `entidadUsuarioId` es el id del `UsuarioEntidad` (`id` en 5.8, `usuarioId` en 5.7).

### 6.10 `GET Entidad/BuscarPorGrupo?grupoId={id}`

Respuesta `datos`: `[ { "entidadId": "guid", "descripcion": "Entidad Uno", "conexionActiva": true } ]`.

### 6.11 `GET Entidad/BuscarNoAsignadasPorGrupo?grupoId={id}`

Respuesta `datos`: `[ { "id": "guid", "descripcion": "Entidad Tres" } ]`. Si `datos` no es
un arreglo se interpreta como lista vacía.

## 7. Operaciones de escritura: qué evalúa el frontend

Para `Crear`, `Actualizar`, `Eliminar`, `Agregar*` y `Quitar*` el frontend **no lee el cuerpo de la
respuesta**: considera éxito cualquier respuesta 2xx (se recomienda `{ "datos": null, "codigo": 200, "mensaje": "..." }`)
y error cualquier otra, mostrando `message`/`mensaje` del cuerpo si existe.

## 8. Nueva solicitud (API nativa, `/api/equisigner`)

A diferencia de `/Gestion`, la API nativa **no usa la envoltura** `{ datos, codigo, mensaje }`: el éxito es el DTO directo y los
errores son códigos HTTP reales con cuerpo `{ "mensaje": "...", "errores": [...]? }` (400 validación o regla de negocio, 404 no
encontrado). El frontend muestra `mensaje` (ver `errorDetail`).

### 8.1 `POST /api/equisigner/solicitud`

Cuerpo: `{ "entidadId": "guid", "identificacion": "", "email": "", "celular": "", "codigo": "", "envioLink": 0|1, "emailNotificantes": "", "archivo": ["<pdf en base64>"] }`
(`codigo` y `emailNotificantes` solo si no están vacíos; hasta 10 PDF de 20 MB). `entidadId` se elige del catálogo `Entidad/Buscar`.

Respuesta **201**: la solicitud creada, p. ej. `{ "id": "guid", "estadoId": "guid", "entidadId": "guid", "identificacion": "", "email": "", "fechaVigencia": "...", "urlFirma": "..." }`.
La pantalla usa `id`, `urlFirma`, `email` y `fechaVigencia`.
