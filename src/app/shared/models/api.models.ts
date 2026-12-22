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

/** Elemento de catálogo (estado, entidad o tipo): `id` es un Guid. */
export interface Catalogo {
  id: string;
  descripcion: string;
}

/** Parámetros de paginación del cuerpo de las búsquedas. */
export interface PageRequest {
  page: number;
  pageSize: number;
}
