import { HttpTestingController, TestRequest } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MessageService } from 'primeng/api';
import { Table } from 'primeng/table';
import { envelope, provideTestingBase, TEST_API_URL } from '../../../../testing/test-providers';
import { AccessProfile } from '../../../core/permissions/permissions.models';
import { SolicitudItem } from '../models/solicitud.models';
import { SolicitudesTableComponent } from './solicitudes-table.component';

const ADMIN: AccessProfile = { status: 'autorizado', isAdmin: true, securityFilters: {} };
const VISOR: AccessProfile = {
  status: 'autorizado',
  isAdmin: false,
  securityFilters: { UsuarioEntidadId: 7, UsuarioEntidadEmail: 'visor@test.example' },
};

const item = (id: string): SolicitudItem => ({
  solicitudId: id,
  solicitud: {
    id,
    codigo: 'C',
    identificacion: '0102030405',
    celular: '099',
    email: `${id}@cliente.example`,
    usuario: 'u',
    fechaIngreso: '2026-03-10T15:30:00',
    fechaVigencia: '',
    ingresoGestorDocumental: 0,
    signUuid: '',
    docId: '',
    urlFirma: '',
    motivoRechazo: '',
    solicitudValida: 1,
    estado: { id: '00000000-0000-0000-0000-000000000001', descripcion: 'Firmado' },
    entidad: { id: '00000000-0000-0000-0000-000000000002', descripcion: 'Entidad Uno' },
    tipo: null,
    detalles: [],
  },
});

const page = (items: SolicitudItem[], total: number | null = items.length) =>
  envelope({ total, page: 1, pageSize: 10, data: items });

describe('SolicitudesTableComponent', () => {
  let fixture: ComponentFixture<SolicitudesTableComponent>;
  let http: HttpTestingController;
  let toasts: ReturnType<typeof vi.spyOn>;

  const QUERY_URL = `${TEST_API_URL}/Solicitud/GetByFilters`;
  const expectQuery = (): TestRequest => http.expectOne(QUERY_URL);
  const lastToast = () =>
    toasts.mock.calls.at(-1)?.[0] as { severity: string; summary: string; detail: string };
  const host = () => fixture.nativeElement as HTMLElement;

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SolicitudesTableComponent],
      providers: provideTestingBase(),
    }).compileComponents();
    fixture = TestBed.createComponent(SolicitudesTableComponent);
    http = TestBed.inject(HttpTestingController);
    toasts = vi.spyOn(TestBed.inject(MessageService), 'add');
  });

  afterEach(() => http.verify());

  it('no consulta la API mientras el acceso no está resuelto', async () => {
    await settle();
    http.expectNone(QUERY_URL);
  });

  it('administrador: consulta la primera página sin filtros de seguridad y pinta las filas', async () => {
    fixture.componentRef.setInput('access', ADMIN);
    await settle();

    const req = expectQuery();
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ page: 1, pageSize: 10 });
    req.flush(page([item('guid-1'), item('guid-2')], 25));
    await settle();

    const headers = [...host().querySelectorAll('th')].map((th) => th.textContent?.trim());
    expect(headers).toEqual([
      'ID',
      'Identificación',
      'Email',
      'Entidad',
      'Estado',
      'Fecha Ingreso',
      'Acciones',
    ]);
    const rows = host().querySelectorAll('tbody tr');
    expect(rows.length).toBe(2);
    const cells = [...rows[0].querySelectorAll('td')].map((td) => td.textContent?.trim());
    expect(cells.slice(0, 5)).toEqual([
      'guid-1',
      '0102030405',
      'guid-1@cliente.example',
      'Entidad Uno',
      'Firmado',
    ]);
    expect(cells[5]).toMatch(/3\/10\/26/);
    expect(rows[0].querySelector('button')?.textContent).toContain('Descargar');
    expect(host().querySelector('.p-paginator, p-paginator')).not.toBeNull();
  });

  it('usuario no administrador: añade UsuarioEntidadId y UsuarioEntidadEmail al cuerpo', async () => {
    fixture.componentRef.setInput('access', VISOR);
    await settle();
    const req = expectQuery();
    expect(req.request.body).toEqual({
      page: 1,
      pageSize: 10,
      UsuarioEntidadId: 7,
      UsuarioEntidadEmail: 'visor@test.example',
    });
    req.flush(page([item('g')]));
  });

  it('al cambiar los filtros recarga la primera página combinando usuario y seguridad', async () => {
    fixture.componentRef.setInput('access', VISOR);
    await settle();
    expectQuery().flush(page([item('g')]));

    fixture.componentRef.setInput('filtros', { identificacion: '99', estadoId: '00000000-0000-0000-0000-000000000004' });
    await settle();
    const req = expectQuery();
    expect(req.request.body).toEqual({
      page: 1,
      pageSize: 10,
      identificacion: '99',
      estadoId: '00000000-0000-0000-0000-000000000004',
      UsuarioEntidadId: 7,
      UsuarioEntidadEmail: 'visor@test.example',
    });
    req.flush(page([item('g')]));
  });

  it('la paginación solicita la página y el tamaño correctos', async () => {
    fixture.componentRef.setInput('access', ADMIN);
    await settle();
    expectQuery().flush(page([item('g')], 100));
    await settle();

    const table = fixture.debugElement.query(By.directive(Table)).componentInstance as Table;
    table.onLazyLoad.emit({ first: 20, rows: 20 });
    const req = expectQuery();
    expect(req.request.body).toEqual({ page: 2, pageSize: 20 });
    req.flush(page([item('g')], 100));
  });

  it('sin resultados muestra el aviso informativo', async () => {
    fixture.componentRef.setInput('access', ADMIN);
    await settle();
    expectQuery().flush(page([]));
    expect(lastToast()).toMatchObject({ severity: 'info', summary: 'Sin resultados' });
  });

  it('si el total viene nulo usa la cantidad de filas', async () => {
    fixture.componentRef.setInput('access', ADMIN);
    await settle();
    expectQuery().flush(page([item('a'), item('b')], null));
    expect(
      (fixture.componentInstance as unknown as { totalRecords: () => number }).totalRecords(),
    ).toBe(2);
  });

  it('error de la API: toast con el mensaje del servidor y tabla vacía', async () => {
    fixture.componentRef.setInput('access', ADMIN);
    await settle();
    expectQuery().flush({ message: 'Fallo interno' }, { status: 500, statusText: 'Server Error' });
    expect(lastToast()).toMatchObject({
      severity: 'error',
      summary: 'Error al obtener solicitudes',
      detail: 'Fallo interno',
    });
    await settle();
    expect(host().querySelectorAll('tbody tr td').length).toBeLessThanOrEqual(1);
  });

  it('error sin mensaje del servidor usa "Error desconocido"', async () => {
    fixture.componentRef.setInput('access', ADMIN);
    await settle();
    expectQuery().flush(null, { status: 500, statusText: 'Server Error' });
    expect(lastToast().detail).toBe('Error desconocido');
  });

  it('acceso no autorizado: no consulta la API y deja la tabla vacía', async () => {
    fixture.componentRef.setInput('access', {
      status: 'sin-permisos',
      isAdmin: false,
      securityFilters: {},
    });
    await settle();
    http.expectNone(QUERY_URL);
  });

  describe('descarga de documentos', () => {
    const DOC_URL = `${TEST_API_URL}/Documento/Descargar`;
    let downloads: string[];

    beforeEach(async () => {
      downloads = [];
      vi.stubGlobal(
        'URL',
        Object.assign(globalThis.URL, {
          createObjectURL: () => 'blob:x',
          revokeObjectURL: () => undefined,
        }),
      );
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
        this: HTMLAnchorElement,
      ) {
        downloads.push(this.download);
      });
      fixture.componentRef.setInput('access', ADMIN);
      await settle();
      expectQuery().flush(page([item('guid-1')]));
      await settle();
    });

    afterEach(() => {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    });

    const clickDescargar = () =>
      (host().querySelector('tbody button') as HTMLButtonElement).click();
    const flushDoc = (body: unknown, opts?: { status: number; statusText: string }) => {
      const req = http.expectOne((r) => r.url === DOC_URL);
      expect(req.request.params.get('guid')).toBe('guid-1');
      req.flush(body as object, opts);
    };

    it('un documento: Solicitud_<id>.pdf', () => {
      clickDescargar();
      flushDoc([btoa('%PDF')]);
      expect(downloads).toEqual(['Solicitud_guid-1.pdf']);
    });

    it('varios documentos: Solicitud_<id>_<n>.pdf', () => {
      clickDescargar();
      flushDoc([btoa('%PDF-a'), btoa('%PDF-b')]);
      expect(downloads).toEqual(['Solicitud_guid-1_1.pdf', 'Solicitud_guid-1_2.pdf']);
    });

    it('sin documentos: aviso y ninguna descarga', () => {
      clickDescargar();
      flushDoc([]);
      expect(downloads).toEqual([]);
      expect(lastToast()).toMatchObject({ severity: 'warn', summary: 'Sin documentos' });
    });

    it('error HTTP: toast de error', () => {
      clickDescargar();
      flushDoc({}, { status: 500, statusText: 'Server Error' });
      expect(lastToast()).toMatchObject({
        severity: 'error',
        detail: 'No se pudo descargar el documento',
      });
    });

    it('base64 inválido: toast de error en lugar de excepción', () => {
      clickDescargar();
      flushDoc(['***']);
      expect(downloads).toEqual([]);
      expect(lastToast()).toMatchObject({
        severity: 'error',
        detail: 'No se pudo descargar el documento',
      });
    });
  });
});
