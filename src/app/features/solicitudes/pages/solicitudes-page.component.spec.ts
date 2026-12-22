import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MessageService } from 'primeng/api';
import {
  envelope,
  provideTestingBase,
  stubMemoryLocalStorage,
  TEST_API_URL,
} from '../../../../testing/test-providers';
import { CurrentUserService } from '../../../core/user/current-user.service';
import { SolicitudesPageComponent } from './solicitudes-page.component';

describe('SolicitudesPageComponent', () => {
  let fixture: ComponentFixture<SolicitudesPageComponent>;
  let http: HttpTestingController;
  let toasts: ReturnType<typeof vi.spyOn>;

  const PERMISOS = `${TEST_API_URL}/UsuarioEntidad/ObtenerPermisosByEmail`;
  const SOLICITUDES = `${TEST_API_URL}/Solicitud/GetByFilters`;
  const calls = () =>
    toasts.mock.calls as unknown as Array<[{ severity: string; summary: string; detail: string }]>;
  const summaries = () => calls().map(([m]) => m.summary);

  async function settle() {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  function start(email = 'admin@test.example') {
    TestBed.inject(CurrentUserService).setUser(email ? { email } : { email: '' });
    fixture = TestBed.createComponent(SolicitudesPageComponent);
    fixture.detectChanges();
  }

  function flushCatalogos() {
    http
      .expectOne(`${TEST_API_URL}/Estado/Buscar`)
      .flush(envelope([{ id: '00000000-0000-0000-0000-000000000001', descripcion: 'Firmado' }]));
    http
      .expectOne(`${TEST_API_URL}/Entidad/Buscar`)
      .flush(
        envelope([{ id: '00000000-0000-0000-0000-000000000005', descripcion: 'Entidad Cinco' }]),
      );
  }

  beforeEach(async () => {
    stubMemoryLocalStorage();
    await TestBed.configureTestingModule({
      imports: [SolicitudesPageComponent],
      providers: [...provideTestingBase(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    toasts = vi.spyOn(TestBed.inject(MessageService), 'add');
  });

  afterEach(() => {
    http.verify();
    vi.unstubAllGlobals();
  });

  it('administrador: carga permisos, catálogos y la primera página sin filtros de seguridad', async () => {
    start();
    flushCatalogos();
    http
      .expectOne((r) => r.url === PERMISOS)
      .flush(
        envelope({
          usuarioId: 1,
          email: 'admin@test.example',
          permiso: { descripcion: 'Administrador' },
        }),
      );
    await settle();
    const req = http.expectOne(SOLICITUDES);
    expect(req.request.body).toEqual({ page: 1, pageSize: 10 });
    req.flush(envelope({ total: 0, page: 1, pageSize: 10, data: [] }));
    expect(fixture.nativeElement.textContent).toContain('Consulta de Solicitudes');
  });

  it('Buscar aplica los filtros, avisa y recarga la primera página (con filtros de seguridad)', async () => {
    start();
    flushCatalogos();
    http
      .expectOne((r) => r.url === PERMISOS)
      .flush(
        envelope({
          usuarioId: 3,
          email: 'visor@test.example',
          permiso: { descripcion: 'Visualizador' },
        }),
      );
    await settle();
    http.expectOne(SOLICITUDES).flush(envelope({ total: 0, page: 1, pageSize: 10, data: [] }));

    const input = fixture.nativeElement.querySelector(
      'input[placeholder="Identificación"]',
    ) as HTMLInputElement;
    input.value = '0999';
    input.dispatchEvent(new Event('input'));
    const buscar = [...fixture.nativeElement.querySelectorAll('button')].find(
      (b) => (b as HTMLElement).textContent?.trim() === 'Buscar',
    ) as HTMLButtonElement;
    buscar.click();
    await settle();

    expect(summaries()).toContain('Filtros aplicados');
    const req = http.expectOne(SOLICITUDES);
    expect(req.request.body).toEqual({
      page: 1,
      pageSize: 10,
      identificacion: '0999',
      UsuarioEntidadId: 3,
      UsuarioEntidadEmail: 'visor@test.example',
    });
    req.flush(envelope({ total: 0, page: 1, pageSize: 10, data: [] }));
  });

  it('Limpiar avisa y recarga sin filtros de usuario', async () => {
    start();
    flushCatalogos();
    http
      .expectOne((r) => r.url === PERMISOS)
      .flush(
        envelope({
          usuarioId: 1,
          email: 'admin@test.example',
          permiso: { descripcion: 'Administrador' },
        }),
      );
    await settle();
    http.expectOne(SOLICITUDES).flush(envelope({ total: 0, page: 1, pageSize: 10, data: [] }));

    const limpiar = [...fixture.nativeElement.querySelectorAll('button')].find(
      (b) => (b as HTMLElement).textContent?.trim() === 'Limpiar',
    ) as HTMLButtonElement;
    limpiar.click();
    await settle();
    expect(summaries()).toContain('Filtros limpiados');
    expect(http.expectOne(SOLICITUDES).request.body).toEqual({ page: 1, pageSize: 10 });
  });

  it('sin usuario: aviso "Sesión inválida" y no consulta permisos ni solicitudes', async () => {
    start('');
    flushCatalogos();
    await settle();
    http.expectNone((r) => r.url === PERMISOS);
    http.expectNone(SOLICITUDES);
    expect(calls().at(-1)?.[0]).toMatchObject({
      severity: 'warn',
      summary: 'Sesión inválida',
      detail: 'No se encontró información del usuario',
    });
  });

  it('permisos no asignados: aviso "Sin permisos" y no consulta solicitudes', async () => {
    start();
    flushCatalogos();
    http.expectOne((r) => r.url === PERMISOS).flush(envelope(null, 404));
    await settle();
    http.expectNone(SOLICITUDES);
    expect(calls().at(-1)?.[0]).toMatchObject({ severity: 'warn', summary: 'Sin permisos' });
  });

  it('error al validar permisos: aviso "Error de permisos"', async () => {
    start();
    flushCatalogos();
    http.expectOne((r) => r.url === PERMISOS).flush({}, { status: 500, statusText: 'Error' });
    await settle();
    http.expectNone(SOLICITUDES);
    expect(calls().at(-1)?.[0]).toMatchObject({
      severity: 'error',
      summary: 'Error de permisos',
      detail: 'No se pudo validar el acceso del usuario',
    });
  });
});
