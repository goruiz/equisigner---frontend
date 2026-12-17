import { filterValue, toPageRequest } from './table.utils';

describe('table.utils', () => {
  it('calcula página (base 1) y tamaño desde el evento lazy', () => {
    expect(toPageRequest({ first: 0, rows: 10 })).toEqual({ page: 1, pageSize: 10 });
    expect(toPageRequest({ first: 40, rows: 20 })).toEqual({ page: 3, pageSize: 20 });
    expect(toPageRequest({})).toEqual({ page: 1, pageSize: 10 });
  });

  it('lee el valor del filtro de columna (objeto o arreglo)', () => {
    expect(filterValue({ a: { value: 'x', matchMode: 'contains' } }, 'a')).toBe('x');
    expect(filterValue({ a: [{ value: 'y', matchMode: 'contains' }] }, 'a')).toBe('y');
    expect(filterValue({}, 'a')).toBeUndefined();
    expect(filterValue(undefined, 'a')).toBeUndefined();
  });
});
