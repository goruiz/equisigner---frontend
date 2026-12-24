import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { DynamicDialogConfig } from 'primeng/dynamicdialog';
import { envelope, provideTestingBase, TEST_API_URL } from '../../../../testing/test-providers';
import { SolicitudDetalleDialogComponent } from './solicitud-detalle-dialog.component';

describe('SolicitudDetalleDialogComponent', () => {
  let http: HttpTestingController;

  function create(data: unknown) {
    TestBed.configureTestingModule({
      imports: [SolicitudDetalleDialogComponent],
      providers: [...provideTestingBase(), { provide: DynamicDialogConfig, useValue: { data } }],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(SolicitudDetalleDialogComponent);
    fixture.detectChanges();
    return fixture;
  }

  const text = (f: { nativeElement: HTMLElement }) => f.nativeElement.textContent ?? '';
  /** Pares término → valor de las listas de detalle (`<dt>`/`<dd>`). */
  const datos = (f: { nativeElement: HTMLElement }) =>
    Object.fromEntries(
      [...f.nativeElement.querySelectorAll('dl > div')].map((d) => [
        d.querySelector('dt')?.textContent?.trim(),
        d.querySelector('dd')?.textContent?.trim(),
      ]),
    );
  const GUID_URL = `${TEST_API_URL}/Solicitud/Buscar/Unico/Guid`;

  afterEach(() => http.verify());

  it('consulta la solicitud por GUID y muestra estado, entidad, fecha y URL de firma', async () => {
    const fixture = create({
      guid: 'g-1',
      parametros: {
        IDFIRMA: 'g-1',
        AGENTE: 'Agente X',
        NOMBRES: 'Juan',
        POLIZA: 'P-9',
        ENDOSO: '3',
        RAMO: 'Vida',
      },
    });

    expect(text(fixture)).toContain('Cargando información de la solicitud');
    const req = http.expectOne((r) => r.url === GUID_URL);
    expect(req.request.params.get('guid')).toBe('g-1');
    req.flush(
      envelope({
        solicitudId: 'g-1',
        solicitud: {
          id: 'g-1',
          estado: { id: 1, descripcion: 'Firmado' },
          entidad: { id: 2, descripcion: 'Entidad Uno' },
          email: 'a@b.c',
          celular: '1',
          fechaIngreso: '2026-03-10',
          urlFirma: 'https://firma.example/x',
          parametros: {},
        },
      }),
    );
    await fixture.whenStable();
    fixture.detectChanges();

    expect(datos(fixture)).toMatchObject({
      Agente: 'Agente X',
      Póliza: 'P-9',
      Estado: 'Firmado',
      Entidad: 'Entidad Uno',
      'Fecha Ingreso': '2026-03-10',
      'URL Firma': 'https://firma.example/x',
    });
    expect(text(fixture)).not.toContain('Cargando');
  });

  it('muestra "Solicitud no encontrada" si la API no devuelve solicitud', async () => {
    const fixture = create({ guid: 'g-2' });
    http.expectOne((r) => r.url === GUID_URL).flush(envelope(null));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(text(fixture)).toContain('Solicitud no encontrada');
  });

  it('muestra un error si la consulta falla', async () => {
    const fixture = create({ guid: 'g-3' });
    http.expectOne((r) => r.url === GUID_URL).flush({}, { status: 500, statusText: 'Error' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(text(fixture)).toContain('Error al consultar la solicitud');
  });

  it('sin GUID no consulta y avisa', () => {
    const fixture = create({ guid: '' });
    http.expectNone((r) => r.url === GUID_URL);
    expect(text(fixture)).toContain('GUID no recibido');
  });
});
