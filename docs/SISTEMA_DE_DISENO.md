# Sistema de diseño

Todo el aspecto visual de Equisigner sale de **dos archivos** y de una biblioteca de clases reutilizables. Cambiar un valor en el origen se refleja en todas las pantallas (incluido PrimeNG y la página pública de firma).

## Dónde se cambia cada cosa

| Quiero cambiar…                                         | Archivo                                    |
| ------------------------------------------------------- | ------------------------------------------ |
| El color de marca (botones, foco, enlaces, logotipo)    | `src/app/core/theme/equisigner.preset.ts` → `semantic.primary` |
| La escala de grises (fondos, bordes, texto atenuado)    | `equisigner.preset.ts` → `colorScheme.light.surface` |
| Aspecto de tablas, diálogos, botones de PrimeNG         | `equisigner.preset.ts` → `components`      |
| Tipografía, espaciado, radios, sombras, tamaños de layout | `src/styles/_tokens.scss`                |
| El color de un estado (éxito, aviso, error, info)       | `_tokens.scss` → mapa `$tones` (una línea) |
| Cómo se ve una insignia, aviso, tarjeta, campo…         | `src/styles/_components.scss`              |

**Regla de oro:** ningún componente usa colores, radios ni tamaños literales; solo `var(--eq-*)`. Si falta un valor, se añade como token.

## Estructura de `src/styles/`

```
styles.scss            punto de entrada (primeicons, tipografía Inter, y los parciales en orden)
styles/_tokens.scss    variables CSS --eq-* (única fuente de verdad)
styles/_mixins.scss    puntos de ruptura (sm 640 · md 768 · lg 1024) y mixin de tonos
styles/_base.scss      reinicio, tipografía base, foco, utilidades (.stack, .text-muted, .mono, .sr-only, .link)
styles/_layout.scss    .page, .page-header, .brand
styles/_components.scss biblioteca de componentes (ver abajo)
styles/_primeng.scss   ajustes estructurales sobre PrimeNG que el preset no puede expresar
```

Los componentes solo tienen SCSS propio cuando es **composición exclusiva** de su pantalla (`shell.component.scss`, `firma-page.component.scss`). Importan los puntos de ruptura con `@use '../../styles/mixins' as m;`.

## Tipografía

Inter (variable, autoalojada con `@fontsource-variable/inter`: sin peticiones a terceros). Escala: `--eq-text-xs … 2xl`; el cuerpo es `--eq-text-md` (15 px).

## Biblioteca de componentes (clases)

| Patrón | Clases | Notas |
| ------ | ------ | ----- |
| Página | `.page`, `.page--narrow`, `.page-header` | Cabecera con `<app-page-header>` |
| Tarjeta / bloque | `.card` (`--pad`, `--flush`), `.card__title`, `.panel` (`--danger`) | `--flush` para tablas a sangre |
| Formulario | `.field` (`__hint`, `__error`, `__req`, `--full`), `.form-grid` (`--2`), `.switch-row`, `.check-card` | Error: `<app-field-error>` |
| Campo nativo | `.input` (`--otp`) | Mismo aspecto que `pInputText`, para páginas sin PrimeNG |
| Botón nativo | `.btn` + `--primary/--secondary/--danger/--ghost/--ghost-danger`, `--lg`, `--block` | Con PrimeNG se usa `<p-button>` |
| Acciones | `.actions` (`--end`, `--center`, `--divided`, `--sticky`) | En móvil se apilan a todo el ancho |
| Aviso | `.alert--success/warn/danger/info` | |
| Insignia | `.badge` + `--success/warn/danger/info/neutral/brand`, `--dot` | `<app-estado-tag>`, `<app-solicitud-estado-tag>` |
| Estado vacío / mensaje | `.empty-state` + tono, `--card`, `__extra` | `<app-empty-state [tone]>` |
| Detalle | `dl.detail-list` | Pares término/valor responsivos |
| Pasos | `.step-title` (`__num`), `.stepper` (`__item--current/--done`, `__button`) | Encabezado numerado e indicador de progreso; los pasos hechos permiten volver atrás |
| Archivos | `.dropzone`, `.file-list`, `.file-item` | |
| Otros | `.segmented`, `.viewer`, `.toolbar`, `.search-input`, `.spinner`, `.skeleton`, `.brand` | |
| Tablas | `.table-primary`, `.table-muted`, `.table-id`, `.table-actions`, `.col-actions` | Estilo base en el preset |
| Diálogos | `styleClass="dialog--sm\|md\|lg"` | 30 / 36 / 56 rem, máx. 95 vw |

### Tonos

`.badge`, `.alert`, `.empty-state` y `.panel` comparten el mismo mecanismo: un modificador de tono (`--success`…) fija cuatro variables locales (`--tone`, `--tone-soft`, `--tone-border`, `--tone-ink`) que el componente consume. Añadir un tono nuevo es una entrada en `$tones` (tokens) y otra en `$tones` (mixins).

## Layout y navegación

- **≥ 1024 px:** barra lateral fija (marca, navegación agrupada en *Solicitudes* y *Administración*, usuario).
- **< 1024 px:** barra superior (marca + usuario) y navegación inferior, al alcance del pulgar. Los elementos `sticky` inferiores se desplazan solos sobre ella (`--eq-sticky-offset`).

## Accesibilidad

Contraste AA en texto y estados (el ámbar usa el tinte 800); foco visible en todos los controles; `aria-current` en la navegación; los estados no dependen solo del color (punto + texto en las insignias, icono en los mensajes); `prefers-reduced-motion` respetado; objetivos táctiles ≥ 40 px.

## Modo oscuro

`providePrimeNG` ya declara `darkModeSelector: '.app-dark'`. Como los tokens `--eq-*` derivan de `--p-surface-*` y `--p-primary-*`, solo hace falta definir `colorScheme.dark` en el preset para activarlo.

## Validación de formularios

Las reglas de cédula/RUC (con dígito verificador), celular, nombres y correos viven en un solo lugar: `src/app/shared/validators/form-validators.ts` (`Validadores`, `mensajeError`). Los formularios las reutilizan y muestran el error con `<app-field-error>`.
