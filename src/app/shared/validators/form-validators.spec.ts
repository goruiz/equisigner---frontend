import { FormControl, Validators } from '@angular/forms';
import {
  Validadores,
  esCedulaValida,
  esCelularValido,
  esCorreoValido,
  esIdentificacionValida,
  esListaCorreosValida,
  esNombreValido,
  esRucValido,
  mensajeError,
  normalizarCelular,
} from './form-validators';

describe('form-validators', () => {
  describe('cédula', () => {
    it('acepta cédulas con dígito verificador correcto', () => {
      expect(esCedulaValida('1710034065')).toBe(true);
      expect(esCedulaValida('0926687856')).toBe(true);
    });

    it('rechaza dígito verificador, provincia, tercer dígito y longitud inválidos', () => {
      expect(esCedulaValida('1710034066')).toBe(false); // verificador
      expect(esCedulaValida('2510034065')).toBe(false); // provincia 25
      expect(esCedulaValida('1760034065')).toBe(false); // tercer dígito 6
      expect(esCedulaValida('171003406')).toBe(false); // 9 dígitos
      expect(esCedulaValida('17100340a5')).toBe(false); // no numérica
    });
  });

  describe('RUC', () => {
    it('acepta RUC de persona natural, sociedad privada y entidad pública', () => {
      expect(esRucValido('1710034065001')).toBe(true); // natural: cédula + 001
      expect(esRucValido('1792146739001')).toBe(true); // sociedad privada (tercer dígito 9)
      expect(esRucValido('1760001550001')).toBe(true); // entidad pública (tercer dígito 6)
    });

    it('rechaza establecimiento 000, verificador incorrecto y longitud inválida', () => {
      expect(esRucValido('1710034065000')).toBe(false);
      expect(esRucValido('1792146738001')).toBe(false);
      expect(esRucValido('171003406500')).toBe(false);
    });
  });

  it('identificación: acepta cédula o RUC y rechaza el resto', () => {
    expect(esIdentificacionValida('1710034065')).toBe(true);
    expect(esIdentificacionValida(' 1710034065001 ')).toBe(true);
    expect(esIdentificacionValida('12345')).toBe(false);
    expect(esIdentificacionValida('AB1234567')).toBe(false);
  });

  it('celular: móvil ecuatoriano (09…) o internacional (+…), ignorando espacios y guiones', () => {
    expect(esCelularValido('0991234567')).toBe(true);
    expect(esCelularValido('099 123-4567')).toBe(true);
    expect(esCelularValido('+593991234567')).toBe(true);
    expect(esCelularValido('0891234567')).toBe(false);
    expect(esCelularValido('099123456')).toBe(false);
    expect(esCelularValido('+59')).toBe(false);
    expect(esCelularValido('abcdefghij')).toBe(false);
    expect(normalizarCelular('099 123-4567')).toBe('0991234567');
  });

  it('nombre: letras (con tildes, ñ, apóstrofo y guion) separadas por un espacio', () => {
    expect(esNombreValido('María José')).toBe(true);
    expect(esNombreValido("O'Connor")).toBe(true);
    expect(esNombreValido('Ñusta Pérez-Gómez')).toBe(true);
    expect(esNombreValido('Ana2')).toBe(false);
    expect(esNombreValido('Ana  López')).toBe(false);
    expect(esNombreValido('-Ana')).toBe(false);
    expect(esNombreValido('@na')).toBe(false);
  });

  it('correo: exige dominio con punto y extensión de 2+ letras', () => {
    expect(esCorreoValido('ana.perez+firma@empresa.com.ec')).toBe(true);
    expect(esCorreoValido('ana@empresa')).toBe(false);
    expect(esCorreoValido('ana@empresa.c')).toBe(false);
    expect(esCorreoValido('ana @empresa.com')).toBe(false);
    expect(esCorreoValido('@empresa.com')).toBe(false);
  });

  it('lista de correos: separados por coma, vacía permitida', () => {
    expect(esListaCorreosValida('a@x.com, b@y.org')).toBe(true);
    expect(esListaCorreosValida('')).toBe(true);
    expect(esListaCorreosValida('a@x.com, malo')).toBe(false);
  });

  describe('validadores de Angular', () => {
    it('dejan pasar el vacío (lo exige Validators.required) y marcan el error por su clave', () => {
      expect(Validadores.celular(new FormControl(''))).toBeNull();
      expect(Validadores.celular(new FormControl('123'))).toEqual({ celular: true });
      expect(Validadores.identificacion(new FormControl('1710034065'))).toBeNull();
      expect(Validadores.correo(new FormControl('x'))).toEqual({ correo: true });
    });
  });

  describe('mensajeError', () => {
    const mensajes = { required: 'Obligatorio.', celular: 'Formato inválido.' };

    it('devuelve el mensaje del primer error conocido, o null si es válido', () => {
      const c = new FormControl('', [Validators.required, Validadores.celular]);
      expect(mensajeError(c, mensajes)).toBe('Obligatorio.');
      c.setValue('12');
      expect(mensajeError(c, mensajes)).toBe('Formato inválido.');
      c.setValue('0991234567');
      expect(mensajeError(c, mensajes)).toBeNull();
      expect(mensajeError(null, mensajes)).toBeNull();
    });
  });
});
