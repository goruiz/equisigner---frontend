import { TableLazyLoadEvent } from 'primeng/table';
import { PageRequest } from '../models/api.models';

/** Opciones del filtro de estado (booleano) de las tablas. */
export const ESTADO_OPTIONS: { label: string; value: boolean }[] = [
  { label: 'Activo', value: true },
  { label: 'Inactivo', value: false },
];

export const ROWS_PER_PAGE_OPTIONS = [10, 20, 50];
export const DEFAULT_PAGE_SIZE = 10;

/** Traduce un evento lazy de PrimeNG a página (base 1) y tamaño de página. */
export function toPageRequest(event: TableLazyLoadEvent): PageRequest {
  const rows = event.rows ?? DEFAULT_PAGE_SIZE;
  const first = event.first ?? 0;
  return { page: Math.floor(first / rows) + 1, pageSize: rows };
}

/** Valor de un filtro de columna de PrimeNG (objeto único o arreglo de reglas). */
export function filterValue(filters: TableLazyLoadEvent['filters'], field: string): unknown {
  const meta = filters?.[field];
  const first = Array.isArray(meta) ? meta[0] : meta;
  return first?.value;
}
