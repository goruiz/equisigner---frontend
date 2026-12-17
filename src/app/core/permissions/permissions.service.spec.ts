import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  envelope,
  provideTestingBase,
  stubMemoryLocalStorage,
  TEST_API_URL,
} from '../../../testing/test-providers';
import { CurrentUserService } from '../user/current-user.service';
import { AccessProfile } from './permissions.models';
import { PermissionsService } from './permissions.service';

describe('PermissionsService', () => {
  let service: PermissionsService;
  let http: HttpTestingController;
  let user: CurrentUserService;

  const URL = `${TEST_API_URL}/UsuarioEntidad/ObtenerPermisosByEmail`;

  beforeEach(() => {
    stubMemoryLocalStorage();
    TestBed.configureTestingModule({ providers: provideTestingBase() });
    service = TestBed.inject(PermissionsService);
    http = TestBed.inject(HttpTestingController);
    user = TestBed.inject(CurrentUserService);
  });

  afterEach(() => {
    http?.verify();
    vi.unstubAllGlobals();
  });

  const resolve = (): { value?: AccessProfile } => {
    const holder: { value?: AccessProfile } = {};
    service.resolveAccess().subscribe((v) => (holder.value = v));
    return holder;
  };

  const flush = (body: object, opts?: { status: number; statusText: string }) => {
    const req = http.expectOne((r) => r.url === URL);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('email')).toBe('admin@test.example');
    req.flush(body, opts);
  };

  it('sin email de usuario: "sin-sesion" y no consulta la API', () => {
    user.setUser({ email: '' });
    const result = resolve();
    http.expectNone(URL);
    expect(result.value).toEqual({ status: 'sin-sesion', isAdmin: false, securityFilters: {} });
  });

  it('administrador: autorizado, isAdmin y sin filtros de seguridad', () => {
    const result = resolve();
    flush(
      envelope({
        usuarioId: 1,
        email: 'admin@test.example',
        permiso: { descripcion: 'Administrador' },
      }),
    );
    expect(result.value).toEqual({ status: 'autorizado', isAdmin: true, securityFilters: {} });
  });

  it('no administrador: autorizado con UsuarioEntidadId/Email como filtros de seguridad', () => {
    const result = resolve();
    flush(
      envelope({
        usuarioId: 42,
        email: 'visor@test.example',
        permiso: { descripcion: 'Visualizador' },
      }),
    );
    expect(result.value).toEqual({
      status: 'autorizado',
      isAdmin: false,
      securityFilters: { UsuarioEntidadId: 42, UsuarioEntidadEmail: 'visor@test.example' },
    });
  });

  it('codigo distinto de 200 o sin datos: "sin-permisos"', () => {
    let result = resolve();
    flush(envelope(null, 404, 'No existe'));
    expect(result.value?.status).toBe('sin-permisos');

    result = resolve();
    flush(envelope({ usuarioId: 1, email: 'a', permiso: { descripcion: 'Administrador' } }, 500));
    expect(result.value).toEqual({ status: 'sin-permisos', isAdmin: false, securityFilters: {} });
  });

  it('error HTTP: "error" y no es administrador', () => {
    const result = resolve();
    flush({}, { status: 500, statusText: 'Server Error' });
    expect(result.value).toEqual({ status: 'error', isAdmin: false, securityFilters: {} });
  });
});
