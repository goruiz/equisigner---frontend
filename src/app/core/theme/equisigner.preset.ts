import { definePreset } from '@primeuix/themes';
import Lara from '@primeuix/themes/lara';

/** Tema Lara con la paleta verde corporativa del portal de origen (la paleta `secondary` del origen no es un token válido de PrimeNG 21 y no tenía efecto, por lo que se omite). */
export const EquisignerPreset = definePreset(Lara, {
  semantic: {
    primary: {
      50: '#F4FFEB',
      100: '#E1FFCB',
      200: '#C4F99B',
      300: '#049B7E',
      400: '#027361',
      500: '#02493C',
      600: '#003F36',
      700: '#02493C',
      800: '#02493C',
      900: '#02493C',
    },
  },
});
