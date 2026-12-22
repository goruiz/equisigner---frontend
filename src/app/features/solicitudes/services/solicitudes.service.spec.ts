import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideTestingBase, TEST_API_URL } from '../../../../testing/test-providers';
import { SolicitudesService } from './solicitudes.service';

describe('SolicitudesService', () => {
  let service: SolicitudesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideTestingBase() });
    service = TestBed.inject(SolicitudesService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('getPaged: POST Solicitud/GetByFilters con página, tamaño, filtros y seguridad', () => {
    service
      .getPaged(2, 20, {
        identificacion: '123',
        estadoId: '00000000-0000-0000-0000-000000000003',
        UsuarioEntidadId: 9,
        UsuarioEntidadEmail: 'a@b.c',
      })
      .subscribe();
    const req = http.expectOne(`${TEST_API_URL}/Solicitud/GetByFilters`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      page: 2,
      pageSize: 20,
      identificacion: '123',
      estadoId: '00000000-0000-0000-0000-000000000003',
      UsuarioEntidadId: 9,
      UsuarioEntidadEmail: 'a@b.c',
    });
    req.flush({});
  });

  it('getPaged sin filtros envía solo page y pageSize', () => {
    service.getPaged(1, 10).subscribe();
    const req = http.expectOne(`${TEST_API_URL}/Solicitud/GetByFilters`);
    expect(req.request.body).toEqual({ page: 1, pageSize: 10 });
    req.flush({});
  });

  it('getByGuid: GET Solicitud/Buscar/Unico/Guid?guid=', () => {
    service.getByGuid('abc-1').subscribe();
    const req = http.expectOne((r) => r.url === `${TEST_API_URL}/Solicitud/Buscar/Unico/Guid`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('guid')).toBe('abc-1');
    req.flush({});
  });

  it('getEstados y getEntidades: GET de catálogos', () => {
    service.getEstados().subscribe();
    http.expectOne(`${TEST_API_URL}/Estado/Buscar`).flush({});
    service.getEntidades().subscribe();
    http.expectOne(`${TEST_API_URL}/Entidad/Buscar`).flush({});
  });

  it('descargarDocumento: GET Documento/Descargar?guid= devuelve un arreglo de base64', () => {
    let resultado: string[] = [];
    service.descargarDocumento('g-1').subscribe((r) => (resultado = r));
    const req = http.expectOne((r) => r.url === `${TEST_API_URL}/Documento/Descargar`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('guid')).toBe('g-1');
    req.flush(['QQ==', 'Qg==']);
    expect(resultado).toEqual(['QQ==', 'Qg==']);
  });
});
