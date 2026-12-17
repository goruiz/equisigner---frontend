import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideTestingBase, TEST_API_URL } from '../../../../testing/test-providers';
import { UsuariosEntidadService } from './usuarios-entidad.service';

describe('UsuariosEntidadService', () => {
  let service: UsuariosEntidadService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideTestingBase() });
    service = TestBed.inject(UsuariosEntidadService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('getByFilters: POST UsuarioEntidad/GetByFilters', () => {
    service.getByFilters(3, 50, { nombres: 'Ana', estaActivo: false }).subscribe();
    const req = http.expectOne(`${TEST_API_URL}/UsuarioEntidad/GetByFilters`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ page: 3, pageSize: 50, nombres: 'Ana', estaActivo: false });
    req.flush({});
  });

  it('crear: POST y actualizar: PUT', () => {
    const dto = {
      nombres: 'A',
      apellidos: 'B',
      email: 'a@b.c',
      permisoVisualizacionId: 1,
      estaActivo: true,
    };
    service.crear(dto).subscribe();
    const post = http.expectOne(`${TEST_API_URL}/UsuarioEntidad/Crear`);
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual(dto);
    post.flush({});

    service.actualizar({ id: 2, nombres: 'Z' }).subscribe();
    const put = http.expectOne(`${TEST_API_URL}/UsuarioEntidad/Actualizar`);
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ id: 2, nombres: 'Z' });
    put.flush({});
  });

  it('eliminar (DELETE ?id=), getById (GET ?id=) y PermisosVisualizacion (GET)', () => {
    service.eliminar(4).subscribe();
    const del = http.expectOne((r) => r.url === `${TEST_API_URL}/UsuarioEntidad/Eliminar`);
    expect(del.request.method).toBe('DELETE');
    expect(del.request.params.get('id')).toBe('4');
    del.flush({});

    service.getById(5).subscribe();
    const get = http.expectOne((r) => r.url === `${TEST_API_URL}/UsuarioEntidad/GetById`);
    expect(get.request.method).toBe('GET');
    expect(get.request.params.get('id')).toBe('5');
    get.flush({});

    service.getPermisosVisualizacion().subscribe();
    const permisos = http.expectOne(`${TEST_API_URL}/UsuarioEntidad/PermisosVisualizacion`);
    expect(permisos.request.method).toBe('GET');
    permisos.flush({});
  });
});
