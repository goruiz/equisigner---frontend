import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

/**
 * Tema de Equisigner: Aura + paleta corporativa. Es, junto con `src/styles/_tokens.scss`, la fuente de
 * verdad del diseño:
 *  · AQUÍ: la paleta de marca (`primary`), la escala de neutros (`surface`) y el aspecto de los
 *    componentes de PrimeNG. Cambiar `primary` re-colorea botones, foco, selección, enlaces y marca.
 *  · EN `_tokens.scss`: tipografía, espaciado, radios, sombras y tonos de estado. Los radios de este
 *    preset leen `--eq-radius-*` para que PrimeNG y el CSS propio nunca se desincronicen.
 *
 * Contraste (WCAG AA): texto blanco sobre `primary.500` ≈ 6:1; `surface.600` (texto atenuado) sobre
 * blanco ≈ 7:1.
 */
export const EquisignerPreset = definePreset(Aura, {
  primitive: {
    borderRadius: {
      none: '0',
      xs: 'var(--eq-radius-xs)',
      sm: 'var(--eq-radius-sm)',
      md: 'var(--eq-radius-md)',
      lg: 'var(--eq-radius-lg)',
      xl: 'var(--eq-radius-xl)',
    },
  },
  semantic: {
    primary: {
      50: '#ecfdf8',
      100: '#d1faee',
      200: '#a5f3dd',
      300: '#6ee7c6',
      400: '#2fc9a4',
      500: '#027361',
      600: '#025f50',
      700: '#02493c',
      800: '#033a31',
      900: '#042f28',
      950: '#021b17',
    },
    formField: {
      borderRadius: '{border.radius.md}',
      paddingX: '0.875rem',
      paddingY: '0.625rem',
    },
    colorScheme: {
      light: {
        // Neutros con un matiz verde-azulado muy leve: armonizan con la marca sin teñir el contenido.
        surface: {
          0: '#ffffff',
          50: '#f6f8f7',
          100: '#edf1f0',
          200: '#dfe5e3',
          300: '#c7d0cd',
          400: '#93a09c',
          500: '#66736f',
          600: '#4c5854',
          700: '#3a4441',
          800: '#252d2b',
          900: '#151b1a',
          950: '#0a0e0d',
        },
        primary: {
          color: '{primary.500}',
          contrastColor: '#ffffff',
          hoverColor: '{primary.600}',
          activeColor: '{primary.700}',
        },
        highlight: {
          background: '{primary.50}',
          focusBackground: '{primary.100}',
          color: '{primary.700}',
          focusColor: '{primary.800}',
        },
      },
    },
  },
  components: {
    button: {
      root: {
        paddingX: '1rem',
        paddingY: '0.5625rem',
        label: { fontWeight: '600' },
      },
    },
    datatable: {
      headerCell: {
        background: '{surface.50}',
        color: '{surface.600}',
        borderColor: '{surface.200}',
        padding: '0.75rem 1rem',
      },
      columnTitle: { fontWeight: '600' },
      row: { hoverBackground: '{surface.50}' },
      bodyCell: { borderColor: '{surface.200}', padding: '0.875rem 1rem' },
      paginatorBottom: { borderColor: '{surface.200}' },
    },
    dialog: {
      root: { borderRadius: '{border.radius.xl}' },
      header: { padding: '1.25rem 1.5rem 0.75rem' },
      title: { fontSize: '1.125rem', fontWeight: '700' },
      content: { padding: '0.25rem 1.5rem 1.5rem' },
    },
  },
});
