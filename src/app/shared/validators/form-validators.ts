import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Validadores de formulario reutilizables (identificación, celular, nombres, correos) y su catálogo de mensajes.
 * Son más estrictos que el backend (que solo exige longitud, y dígitos en el celular) para detectar errores de
 * digitación antes de enviar. Los valores vacíos devuelven `null`: la obligatoriedad es de `Validators.required`.
 */

const NOMBRE = /^\p{L}+(?:[ '’-]\p{L}+)*$/u;
const CORREO = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
const CELULAR_NACIONAL = /^09\d{8}$/;
const CELULAR_INTERNACIONAL = /^\+\d{8,15}$/;

/** Quita espacios y guiones (mismo saneamiento que aplica el backend a la carga masiva). */
export const normalizarCelular = (valor: string): string => valor.replace(/[\s-]/g, '');

export const esCorreoValido = (valor: string): boolean => CORREO.test(valor.trim());

export const esNombreValido = (valor: string): boolean => NOMBRE.test(valor.trim());

export const esCelularValido = (valor: string): boolean => {
  const c = normalizarCelular(valor.trim());
  return CELULAR_NACIONAL.test(c) || CELULAR_INTERNACIONAL.test(c);
};

const digitos = (valor: string): number[] => [...valor].map(Number);
const provinciaValida = (valor: string): boolean => {
  const p = Number(valor.slice(0, 2));
  return (p >= 1 && p <= 24) || p === 30;
};

/** Cédula ecuatoriana: 10 dígitos, provincia válida, tercer dígito < 6 y dígito verificador (módulo 10). */
export function esCedulaValida(valor: string): boolean {
  if (!/^\d{10}$/.test(valor) || !provinciaValida(valor) || Number(valor[2]) > 5) return false;
  const d = digitos(valor);
  const suma = d.slice(0, 9).reduce((acc, n, i) => {
    const producto = n * (i % 2 === 0 ? 2 : 1);
    return acc + (producto > 9 ? producto - 9 : producto);
  }, 0);
  return (10 - (suma % 10)) % 10 === d[9];
}

function verificadorModulo11(d: number[], coeficientes: number[], posicion: number): boolean {
  const resto = coeficientes.reduce((acc, c, i) => acc + c * d[i], 0) % 11;
  return (resto === 0 ? 0 : 11 - resto) === d[posicion];
}

/** RUC ecuatoriano (13 dígitos): persona natural, sociedad privada (3.er dígito 9) o entidad pública (6). */
export function esRucValido(valor: string): boolean {
  if (!/^\d{13}$/.test(valor) || !provinciaValida(valor)) return false;
  const d = digitos(valor);
  const tercero = d[2];
  if (tercero <= 5) return esCedulaValida(valor.slice(0, 10)) && Number(valor.slice(10)) >= 1;
  if (tercero === 9) {
    return verificadorModulo11(d, [4, 3, 2, 7, 6, 5, 4, 3, 2], 9) && Number(valor.slice(10)) >= 1;
  }
  if (tercero === 6) {
    return verificadorModulo11(d, [3, 2, 7, 6, 5, 4, 3, 2], 8) && Number(valor.slice(9)) >= 1;
  }
  return false;
}

/** Cédula (10 dígitos) o RUC (13 dígitos) ecuatorianos válidos. */
export const esIdentificacionValida = (valor: string): boolean => {
  const v = valor.trim();
  return v.length === 10 ? esCedulaValida(v) : v.length === 13 && esRucValido(v);
};

/** Lista de correos separados por coma (formato del campo «Correos a notificar»). */
export const esListaCorreosValida = (valor: string): boolean =>
  valor
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean)
    .every(esCorreoValido);

/** Construye un validador a partir de un predicado: los vacíos pasan, el error se llama `clave`. */
const desde =
  (clave: string, esValido: (valor: string) => boolean): ValidatorFn =>
  (control: AbstractControl): ValidationErrors | null => {
    const valor = typeof control.value === 'string' ? control.value.trim() : '';
    return valor === '' || esValido(valor) ? null : { [clave]: true };
  };

export const Validadores = {
  identificacion: desde('identificacion', esIdentificacionValida),
  celular: desde('celular', esCelularValido),
  nombrePersona: desde('nombre', esNombreValido),
  correo: desde('correo', esCorreoValido),
  listaCorreos: desde('listaCorreos', esListaCorreosValida),
} as const;

/** Mensajes por clave de error; cada formulario declara los de sus campos (ver `mensajeError`). */
export type MensajesError = Partial<Record<string, string>>;

/** Primer mensaje aplicable a los errores del control, o `null` si es válido. */
export function mensajeError(
  control: AbstractControl | null,
  mensajes: MensajesError,
): string | null {
  const errores = control?.errors;
  if (!errores) return null;
  const clave = Object.keys(errores).find((k) => mensajes[k]);
  return clave ? (mensajes[clave] ?? null) : null;
}
