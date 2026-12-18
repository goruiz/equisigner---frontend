# Página pública de firma (`/firmar/:guid`)

Pantalla que abre el firmante desde el enlace del correo. Diseño propio, mobile-first, fuera del shell de administración y sin comprobación de permisos (el firmante no tiene usuario). Código en `src/app/features/firma`.

## Flujo
1. Carga `GET /api/equisigner/firma-publica/{guid}` (estado, datos enmascarados, documentos).
2. Según `estado`:
   - **Pendiente**: resumen (entidad, firmante, identificación y correo enmascarados, vigencia) → visor PDF (embebido con "Abrir documento" y "Descargar PDF"; algunos móviles no muestran PDF embebidos) → casilla "He revisado el documento y acepto firmarlo electrónicamente" → código OTP solo si `requiereOtp` → **Firmar documento** (con "Firmando…", deshabilitado durante el envío). Debajo, "Rechazar solicitud" abre un formulario con motivo obligatorio (≤ 300) y confirmación.
   - **Firmada**: confirmación, fecha y visor/descarga del documento firmado. **Rechazada** (con motivo), **Anulada**, **Vencida**, **NoDisponible**, **no encontrada** (404 o GUID mal formado, sin consultar la API) y **error de carga** (con "Reintentar").
3. Firmar: `POST .../firmar {aceptaTerminos:true, otp?}`. Éxito → se muestra "Documento firmado" y se recarga la solicitud para traer el documento firmado. Errores: 400 (mensaje del backend y resincronización del estado, p. ej. vencida), 404, **503 firma en curso** (reintentable), sin conexión (reintentable), 5xx (mensaje genérico).
4. Rechazar: `POST .../rechazar {motivo}`.

## Endpoints usados
`GET firma-publica/{guid}`, `GET firma-publica/{guid}/documentos/{id}` (blob), `POST .../firmar`, `POST .../rechazar`. Detalle en el backend: `docs/FIRMA_PUBLICA.md`. La URL base es `apiNativaBaseUrl` (`/api/equisigner`), servida por `NativeApiClient`; `ApiClient` sigue usando `/Gestion`.

## Decisiones y suposiciones (deducidas solo del backend)
- **Términos**: las plantillas/textos de la entidad son textos de correo, no términos legales; por eso solo hay una confirmación explícita de revisión.
- **OTP**: se muestra el campo cuando `requiereOtp` y se valida solo el formato (4–8 dígitos). El backend no verifica el código ni ofrece reenvío antes de firmar (ver `FIRMA_PUBLICA.md` del backend), por lo que **no hay reenvío ni cuenta atrás**: no se simulan.
- **Datos enmascarados**: el navegador nunca recibe identificación, correo ni celular completos; firmar/rechazar solo envían la decisión.
- **Doble envío**: el store ignora una segunda llamada mientras hay un envío en curso y el botón se deshabilita.
- Solicitudes de firma masiva (enlaces de `SolicitudDetalle`) no están cubiertas: devuelven "no encontrada".
- Sin toast: los errores se muestran en línea (`role="alert"`) porque la página está fuera del shell que aloja el `p-toast`; sí se reutilizan `ApiError`/`toApiError`.
- Accesibilidad: foco visible, contraste AA, etiquetas, `aria-invalid`, estados con `role="status"/"alert"`, foco al título tras firmar, `prefers-reduced-motion`. La página añade `noindex` y `referrer: no-referrer`.

## Cómo se compone el enlace
El backend guarda `Solicitud.UrlFirma = {base}{id}` al crear una solicitud individual (`POST /api/equisigner/solicitud`), donde `id` es el GUID de la solicitud y `base` es `Firma:UrlBasePaginaFirma` (config. del backend, p. ej. `https://firma.ejemplo.com/firmar/`) o, si está vacía, la `Url` de la credencial `EQUISIGNERFIRMASIMPLE`. Ese enlace se inserta en el correo en el marcador `[LINK]`. La ruta del frontend debe coincidir: `/firmar/:guid`. Las solicitudes masivas y maestras siguen usando las credenciales heredadas.

## Seguridad
Sin autenticación (decisión del proyecto): el único secreto es el GUID del enlace (no adivinable) y la vigencia. Recomendado: límite de intentos, enlaces de un solo uso, verificación real del OTP, caducidad corta.

## Pruebas
`npm test -- --watch=false`: servicios HTTP (`firma.service.spec`), store (estados, OTP, doble envío, 400/503/red, descarte de respuestas obsoletas), utilidades y página (cada estado, firma, rechazo, OTP, reintentos). Verificación E2E manual: ver `equisigner - Backend/docs/PRUEBA_FIRMA_LOCAL.md`.
