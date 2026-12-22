import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

/**
 * Tema Aura (moderno, limpio) con la paleta verde corporativa (#027361) como color primario.
 * La escala se construye alrededor del verde de marca para que botones, foco, selección y paginador
 * mantengan contraste AA (texto blanco sobre `primary.500` ≈ 6:1).
 */
export const EquisignerPreset = definePreset(Aura, {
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
      borderRadius: '0.625rem',
      paddingX: '0.875rem',
      paddingY: '0.625rem',
    },
    colorScheme: {
      light: {
        surface: {
          0: '#ffffff',
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
          950: '#020617',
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
      root: { borderRadius: '0.625rem', label: { fontWeight: '600' } },
    },
    datatable: {
      headerCell: {
        background: '{surface.50}',
        color: '{surface.600}',
        padding: '0.75rem 1rem',
      },
      bodyCell: { padding: '0.875rem 1rem' },
    },
    dialog: {
      root: { borderRadius: '1rem' },
      title: { fontSize: '1.125rem', fontWeight: '700' },
    },
    tag: { root: { fontWeight: '600', fontSize: '0.75rem' } },
  },
});
