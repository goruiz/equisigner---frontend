import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  provideTestingBase,
  TEST_API_URL,
  TEST_NATIVA_API_URL,
} from '../../../testing/test-providers';
import { ApiClient, NativeApiClient } from './api-client';

describe('ApiClient', () => {
  let api: ApiClient;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideTestingBase() });
    api = TestBed.inject(ApiClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('antepone la URL base configurada', () => {
    api.get('Estado/Buscar').subscribe();
    const req = http.expectOne(`${TEST_API_URL}/Estado/Buscar`);
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('tolera barra inicial en la ruta y final en la URL base', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: provideTestingBase({ apiBaseUrl: `${TEST_API_URL}/` }),
    });
    TestBed.inject(ApiClient).get('/Estado/Buscar').subscribe();
    TestBed.inject(HttpTestingController).expectOne(`${TEST_API_URL}/Estado/Buscar`).flush({});
  });

  it('envía parámetros de consulta como cadenas', () => {
    api.get('Grupo/GetById', { id: 7, activo: true }).subscribe();
    const req = http.expectOne((r) => r.url === `${TEST_API_URL}/Grupo/GetById`);
    expect(req.request.params.get('id')).toBe('7');
    expect(req.request.params.get('activo')).toBe('true');
    req.flush({});
  });

  it('realiza POST y PUT con cuerpo', () => {
    api.post('A/B', { x: 1 }).subscribe();
    const post = http.expectOne(`${TEST_API_URL}/A/B`);
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual({ x: 1 });
    post.flush({});

    api.put('A/C', { y: 2 }).subscribe();
    const put = http.expectOne(`${TEST_API_URL}/A/C`);
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ y: 2 });
    put.flush({});
  });

  it('realiza DELETE con parámetros y DELETE con cuerpo', () => {
    api.delete('A/Eliminar', { id: 3 }).subscribe();
    const del = http.expectOne((r) => r.url === `${TEST_API_URL}/A/Eliminar`);
    expect(del.request.method).toBe('DELETE');
    expect(del.request.params.get('id')).toBe('3');
    del.flush({});

    api.deleteWithBody('A/Quitar', { grupoId: 1 }).subscribe();
    const delBody = http.expectOne(`${TEST_API_URL}/A/Quitar`);
    expect(delBody.request.method).toBe('DELETE');
    expect(delBody.request.body).toEqual({ grupoId: 1 });
    delBody.flush({});
  });
});

describe('NativeApiClient', () => {
  let api: NativeApiClient;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideTestingBase() });
    api = TestBed.inject(NativeApiClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('usa apiNativaBaseUrl (/api/equisigner) y no el prefijo /Gestion', () => {
    api.get('firma-publica/abc').subscribe();
    const req = http.expectOne(`${TEST_NATIVA_API_URL}/firma-publica/abc`);
    expect(req.request.method).toBe('GET');
    expect(req.request.url).not.toContain('/Gestion');
    req.flush({});
  });

  it('post envía el cuerpo y getBlob pide un blob', () => {
    api.post('firma-publica/abc/firmar', { aceptaTerminos: true }).subscribe();
    const post = http.expectOne(`${TEST_NATIVA_API_URL}/firma-publica/abc/firmar`);
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual({ aceptaTerminos: true });
    post.flush({});

    api.getBlob('/documentos/1').subscribe();
    const blob = http.expectOne(`${TEST_NATIVA_API_URL}/documentos/1`);
    expect(blob.request.responseType).toBe('blob');
    blob.flush(new Blob(['x']));
  });

  it('tolera barra final en la URL base', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: provideTestingBase({ apiNativaBaseUrl: `${TEST_NATIVA_API_URL}/` }),
    });
    TestBed.inject(NativeApiClient).get('/x').subscribe();
    TestBed.inject(HttpTestingController).expectOne(`${TEST_NATIVA_API_URL}/x`).flush({});
  });
});
