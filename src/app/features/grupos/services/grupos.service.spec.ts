import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideTestingBase, TEST_API_URL } from '../../../../testing/test-providers';
import { GruposService } from './grupos.service';

describe('GruposService', () => {
  let service: GruposService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideTestingBase() });
    service = TestBed.inject(GruposService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  const expectGet = (path: string, params: Record<string, string>) => {
    const req = http.expectOne((r) => r.url === `${TEST_API_URL}/${path}`);
    expect(req.request.method).toBe('GET');
    for (const [k, v] of Object.entries(params)) expect(req.request.params.get(k)).toBe(v);
    req.flush({ datos: [], codigo: 200, mensaje: '' });
  };

  it('getByFilters: POST Grupo/GetByFilters con paginación y filtros', () => {
    service.getByFilters(1, 10, { nombreGrupo: 'ab', estaActivo: true }).subscribe();
    const req = http.expectOne(`${TEST_API_URL}/Grupo/GetByFilters`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      page: 1,
      pageSize: 10,
      nombreGrupo: 'ab',
      estaActivo: true,
    });
    req.flush({});
  });

  it('crear: POST Grupo/Crear con { nombreGrupo }', () => {
    service.crear('Nuevo').subscribe();
    const req = http.expectOne(`${TEST_API_URL}/Grupo/Crear`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ nombreGrupo: 'Nuevo' });
    req.flush({});
  });

  it('actualizar: PUT Grupo/Actualizar', () => {
    service.actualizar({ id: 4, nombreGrupo: 'X', estaActivo: false }).subscribe();
    const req = http.expectOne(`${TEST_API_URL}/Grupo/Actualizar`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ id: 4, nombreGrupo: 'X', estaActivo: false });
    req.flush({});
  });

  it('eliminar y getById usan ?id=', () => {
    service.eliminar(5).subscribe();
    const del = http.expectOne((r) => r.url === `${TEST_API_URL}/Grupo/Eliminar`);
    expect(del.request.method).toBe('DELETE');
    expect(del.request.params.get('id')).toBe('5');
    del.flush({});

    service.getById(6).subscribe();
    expectGet('Grupo/GetById', { id: '6' });
  });

  it('agregar entidad/usuario: POST con cuerpo', () => {
    service.agregarEntidad({ grupoId: 1, entidadId: '00000000-0000-0000-0000-000000000002' }).subscribe();
    const e = http.expectOne(`${TEST_API_URL}/Grupo/AgregarEntidad`);
    expect(e.request.method).toBe('POST');
    expect(e.request.body).toEqual({ grupoId: 1, entidadId: '00000000-0000-0000-0000-000000000002' });
    e.flush({});

    service.agregarUsuario({ grupoId: 1, entidadUsuarioId: 3 }).subscribe();
    const u = http.expectOne(`${TEST_API_URL}/Grupo/AgregarUsuario`);
    expect(u.request.method).toBe('POST');
    expect(u.request.body).toEqual({ grupoId: 1, entidadUsuarioId: 3 });
    u.flush({});
  });

  it('quitar entidad/usuario: DELETE con cuerpo JSON', () => {
    service.quitarEntidad({ grupoId: 1, entidadId: '00000000-0000-0000-0000-000000000002' }).subscribe();
    const e = http.expectOne(`${TEST_API_URL}/Grupo/QuitarEntidad`);
    expect(e.request.method).toBe('DELETE');
    expect(e.request.body).toEqual({ grupoId: 1, entidadId: '00000000-0000-0000-0000-000000000002' });
    e.flush({});

    service.quitarUsuario({ grupoId: 1, entidadUsuarioId: 3 }).subscribe();
    const u = http.expectOne(`${TEST_API_URL}/Grupo/QuitarUsuario`);
    expect(u.request.method).toBe('DELETE');
    expect(u.request.body).toEqual({ grupoId: 1, entidadUsuarioId: 3 });
    u.flush({});
  });

  it('consultas por grupo usan ?grupoId=', () => {
    service.obtenerEntidadesPorGrupo(8).subscribe();
    expectGet('Entidad/BuscarPorGrupo', { grupoId: '8' });
    service.buscarEntidadesNoAsignadas(8).subscribe();
    expectGet('Entidad/BuscarNoAsignadasPorGrupo', { grupoId: '8' });
    service.obtenerUsuariosPorGrupo(8).subscribe();
    expectGet('UsuarioEntidad/BuscarPorGrupo', { grupoId: '8' });
    service.buscarUsuariosNoAsignados(8).subscribe();
    expectGet('UsuarioEntidad/BuscarNoAsignadosPorGrupo', { grupoId: '8' });
  });
});
