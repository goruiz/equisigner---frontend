import { HttpTestingController } from '@angular/common/http/testing';
import { FormGroup } from '@angular/forms';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MessageService } from 'primeng/api';
import { envelope, provideTestingBase, TEST_API_URL } from '../../../../testing/test-providers';
import { SolicitudFiltros } from '../models/solicitud.models';
import { SolicitudesFilterBoxComponent } from './solicitudes-filter-box.component';

describe('SolicitudesFilterBoxComponent', () => {
  let fixture: ComponentFixture<SolicitudesFilterBoxComponent>;
  let component: SolicitudesFilterBoxComponent;
  let http: HttpTestingController;
  let emitted: SolicitudFiltros[];
  let cleared: number;

  const form = () => (component as unknown as { form: FormGroup }).form;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SolicitudesFilterBoxComponent],
      providers: provideTestingBase(),
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SolicitudesFilterBoxComponent);
    component = fixture.componentInstance;
    emitted = [];
    cleared = 0;
    component.aplicarFiltros.subscribe((f) => emitted.push(f));
    component.limpiarFiltros.subscribe(() => cleared++);
    fixture.detectChanges();
    http.expectOne(`${TEST_API_URL}/Estado/Buscar`).flush(
      envelope([
        { id: '00000000-0000-0000-0000-000000000001', descripcion: 'Pendiente' },
        { id: '00000000-0000-0000-0000-000000000002', descripcion: 'Firmado' },
      ]),
    );
    http
      .expectOne(`${TEST_API_URL}/Entidad/Buscar`)
      .flush(envelope([{ id: '00000000-0000-0000-0000-000000000010', descripcion: 'Entidad A' }]));
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('carga los catálogos de estados y entidades mapeando `descripcion` a etiquetas', () => {
    const state = component as unknown as {
      estados: () => { label: string; value: string }[];
      entidades: () => { label: string; value: string }[];
    };
    expect(state.estados()).toEqual([
      { label: 'Pendiente', value: '00000000-0000-0000-0000-000000000001' },
      { label: 'Firmado', value: '00000000-0000-0000-0000-000000000002' },
    ]);
    expect(state.entidades()).toEqual([{ label: 'Entidad A', value: '00000000-0000-0000-0000-000000000010' }]);
  });

  it('Buscar sin datos emite un objeto vacío', () => {
    component.aplicar();
    expect(emitted).toEqual([{}]);
  });

  it('omite valores vacíos o en blanco y conserva los informados', () => {
    form().patchValue({ solicitudId: '   ', identificacion: '0912', estadoId: '00000000-0000-0000-0000-000000000002', entidadId: null });
    component.aplicar();
    expect(emitted).toEqual([{ identificacion: '0912', estadoId: '00000000-0000-0000-0000-000000000002' }]);
  });

  it('el rango de fechas se envía como ISO en fechaInicio y fechaFin', () => {
    const inicio = new Date(2026, 0, 5);
    const fin = new Date(2026, 0, 20);
    form().patchValue({ rangoFechas: [inicio, fin], solicitudId: 'S-1', entidadId: '00000000-0000-0000-0000-000000000010' });
    component.aplicar();
    expect(emitted).toEqual([
      {
        solicitudId: 'S-1',
        entidadId: '00000000-0000-0000-0000-000000000010',
        fechaInicio: inicio.toISOString(),
        fechaFin: fin.toISOString(),
      },
    ]);
  });

  it('un rango incompleto no envía fechaFin', () => {
    const inicio = new Date(2026, 0, 5);
    form().patchValue({ rangoFechas: [inicio, null] });
    component.aplicar();
    expect(emitted).toEqual([{ fechaInicio: inicio.toISOString() }]);
  });

  it('Limpiar restablece el formulario y emite limpiarFiltros', () => {
    form().patchValue({ identificacion: 'x', estadoId: '00000000-0000-0000-0000-000000000001', rangoFechas: [new Date(), new Date()] });
    component.limpiar();
    expect(cleared).toBe(1);
    expect(form().getRawValue()).toEqual({
      solicitudId: '',
      identificacion: '',
      rangoFechas: null,
      estadoId: null,
      entidadId: null,
    });
    component.aplicar();
    expect(emitted).toEqual([{}]);
  });

  it('muestra los botones y campos esperados', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('input[placeholder="Solicitud ID"]')).not.toBeNull();
    expect(el.querySelector('input[placeholder="Identificación"]')).not.toBeNull();
    const labels = [...el.querySelectorAll('button')].map((b) => b.textContent?.trim());
    expect(labels).toEqual(expect.arrayContaining(['Buscar', 'Limpiar']));
  });
});

describe('SolicitudesFilterBoxComponent (errores de catálogo)', () => {
  it('notifica cuando fallan los catálogos', async () => {
    await TestBed.configureTestingModule({
      imports: [SolicitudesFilterBoxComponent],
      providers: provideTestingBase(),
    }).compileComponents();
    const http = TestBed.inject(HttpTestingController);
    const add = vi.spyOn(TestBed.inject(MessageService), 'add');
    const fixture = TestBed.createComponent(SolicitudesFilterBoxComponent);
    fixture.detectChanges();

    http.expectOne(`${TEST_API_URL}/Estado/Buscar`).flush({}, { status: 500, statusText: 'Error' });
    http
      .expectOne(`${TEST_API_URL}/Entidad/Buscar`)
      .flush({}, { status: 500, statusText: 'Error' });

    expect(add).toHaveBeenCalledTimes(2);
    expect(add.mock.calls[0][0]).toMatchObject({
      severity: 'error',
      detail: 'No se pudieron cargar los estados',
    });
    expect(add.mock.calls[1][0]).toMatchObject({ detail: 'No se pudieron cargar las entidades' });
  });
});
