import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideTestingBase, TEST_NATIVA_API_URL } from '../../../../testing/test-providers';
import { DOC_ID, GUID, solicitudDePrueba } from '../testing';
import { FirmaService } from './firma.service';

describe('FirmaService', () => {
  let service: FirmaService;
  let http: HttpTestingController;
  const BASE = `${TEST_NATIVA_API_URL}/firma-publica/${GUID}`;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideTestingBase() });
    service = TestBed.inject(FirmaService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('obtener: GET firma-publica/{guid} sin envoltura', () => {
    let resultado;
    service.obtener(GUID).subscribe((r) => (resultado = r));
    const req = http.expectOne(BASE);
    expect(req.request.method).toBe('GET');
    req.flush(solicitudDePrueba());
    expect(resultado).toEqual(solicitudDePrueba());
  });

  it('obtenerDocumento: GET .../documentos/{id} como blob', () => {
    service.obtenerDocumento(GUID, DOC_ID).subscribe();
    const req = http.expectOne(`${BASE}/documentos/${DOC_ID}`);
    expect(req.request.method).toBe('GET');
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['%PDF']));
  });

  it('firmar: POST .../firmar con aceptación y OTP', () => {
    service.firmar(GUID, { aceptaTerminos: true, otp: '123456' }).subscribe();
    const req = http.expectOne(`${BASE}/firmar`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ aceptaTerminos: true, otp: '123456' });
    req.flush({ estado: 'Firmada', mensaje: 'ok' });
  });

  it('rechazar: POST .../rechazar con el motivo', () => {
    service.rechazar(GUID, 'No corresponde').subscribe();
    const req = http.expectOne(`${BASE}/rechazar`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ motivo: 'No corresponde' });
    req.flush({ estado: 'Rechazada', mensaje: 'ok' });
  });

  it('propaga los errores HTTP como ApiError con el mensaje del servidor', () => {
    let error: { status: number; serverMessage: string | null } | undefined;
    service.firmar(GUID, { aceptaTerminos: true }).subscribe({ error: (e) => (error = e) });
    http.expectOne(`${BASE}/firmar`).flush({ mensaje: 'La solicitud venció' }, { status: 400, statusText: 'Bad Request' });
    expect(error).toMatchObject({ status: 400, serverMessage: 'La solicitud venció' });
  });
});
