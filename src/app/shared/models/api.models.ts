/** Envoltura estándar de las respuestas de la API: `{ datos, codigo, mensaje }`. */
export interface ApiResponse<T> {
  datos: T;
  codigo: number;
  mensaje: string;
}

/** Resultado paginado devuelto por los endpoints `GetByFilters`. */
export interface PagedData<T> {
  total: number | null;
  page: number | null;
  pageSize: number | null;
  data: T[];
}

export type PagedResponse<T> = ApiResponse<PagedData<T>>;

/**
 * Elemento de catálogo. La propiedad se llama `descipcion` (con ese typo) en el contrato
 * de la API; se conserva tal cual en los tipos de transporte.
 */
export interface Catalogo {
  id: number;
  descipcion: string;
}

/** Parámetros de paginación del cuerpo de las búsquedas. */
export interface PageRequest {
  page: number;
  pageSize: number;
}
