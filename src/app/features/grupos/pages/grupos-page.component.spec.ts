import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmationService, MessageService } from 'primeng/api';
import { envelope, provideTestingBase, TEST_API_URL } from '../../../../testing/test-providers';
import { GruposPageComponent } from './grupos-page.component';

describe('GruposPageComponent', () => {
  let fixture: ComponentFixture<GruposPageComponent>;
  let http: HttpTestingController;
  const API = `${TEST_API_URL}/Grupo`;
  const lista = envelope({
    total: 1,
    page: 1,
    pageSize: 10,
    data: [{ id: 3, nombreGrupo: 'Grupo Tres', estaActivo: true }],
  });
  const host = () => fixture.nativeElement as HTMLElement;

  async function settle() {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [GruposPageComponent],
      providers: provideTestingBase(),
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(GruposPageComponent);
    await settle();
    http.expectOne(`${API}/GetByFilters`).flush(lista);
    await settle();
  });

  afterEach(() => http.verify());

  /** Pulsa «eliminar» y acepta la confirmación (simulada) que abre la pantalla. */
  function eliminarConfirmando() {
    const confirm = vi
      .spyOn(TestBed.inject(ConfirmationService), 'confirm')
      .mockImplementation((c) => {
        c.accept?.();
        return TestBed.inject(ConfirmationService);
      });
    botonesFila()[3].click();
    return confirm;
  }

  const botonesFila = () =>
    Array.from(host().querySelectorAll('tbody button')) as HTMLButtonElement[];

  it('muestra el panel Grupos con la fila cargada', () => {
    expect(host().textContent).toContain('Grupos');
    expect(host().querySelector('tbody')?.textContent).toContain('Grupo Tres');
  });

  it('Editar abre el formulario y consulta el grupo por id', async () => {
    botonesFila()[2].click();
    await settle();
    const req = http.expectOne((r) => r.url === `${API}/GetById`);
    expect(req.request.params.get('id')).toBe('3');
    req.flush(envelope({ grupo: { id: 3, nombreGrupo: 'Grupo Tres', estaActivo: true } }));
  });

  it('Gestionar entidades abre el diálogo y consulta asignadas/no asignadas', async () => {
    botonesFila()[0].click();
    await settle();
    http.expectOne((r) => r.url === `${TEST_API_URL}/Entidad/BuscarPorGrupo`).flush(envelope([]));
    http
      .expectOne((r) => r.url === `${TEST_API_URL}/Entidad/BuscarNoAsignadasPorGrupo`)
      .flush(envelope([]));
  });

  it('Gestionar usuarios abre el diálogo y consulta asignados/no asignados', async () => {
    botonesFila()[1].click();
    await settle();
    http
      .expectOne((r) => r.url === `${TEST_API_URL}/UsuarioEntidad/BuscarPorGrupo`)
      .flush(envelope([]));
    http
      .expectOne((r) => r.url === `${TEST_API_URL}/UsuarioEntidad/BuscarNoAsignadosPorGrupo`)
      .flush(envelope([]));
  });

  it('Eliminar pide confirmación y no borra si se cancela', () => {
    const confirm = vi.spyOn(TestBed.inject(ConfirmationService), 'confirm').mockReturnThis();
    botonesFila()[3].click();
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ header: 'Eliminar grupo' }));
    http.expectNone((r) => r.url === `${API}/Eliminar`);
  });

  it('Eliminar confirmado: DELETE ?id= y recarga la tabla', async () => {
    eliminarConfirmando();
    const del = http.expectOne((r) => r.url === `${API}/Eliminar`);
    expect(del.request.method).toBe('DELETE');
    expect(del.request.params.get('id')).toBe('3');
    del.flush(envelope(null));
    http.expectOne(`${API}/GetByFilters`).flush(lista);
  });

  it('Eliminar con error: avisa', () => {
    const add = vi.spyOn(TestBed.inject(MessageService), 'add');
    eliminarConfirmando();
    http
      .expectOne((r) => r.url === `${API}/Eliminar`)
      .flush(null, { status: 500, statusText: 'E' });
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'error', detail: 'No se pudo eliminar el grupo' }),
    );
  });
});
