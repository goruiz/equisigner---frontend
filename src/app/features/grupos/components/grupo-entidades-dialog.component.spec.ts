import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MessageService } from 'primeng/api';
import { envelope, provideTestingBase, TEST_API_URL } from '../../../../testing/test-providers';
import { EntidadOpcionVM, GrupoEntidadVM } from '../models/grupo.models';
import { GrupoEntidadesDialogComponent } from './grupo-entidades-dialog.component';

interface Internals {
  entidades: () => GrupoEntidadVM[];
  entidadesNoAsignadas: () => EntidadOpcionVM[];
  entidadSeleccionada: { (): EntidadOpcionVM | null; set(v: EntidadOpcionVM | null): void };
  agregarEntidad(): void;
  toggleEntidad(item: GrupoEntidadVM, activo: boolean): void;
}

describe('GrupoEntidadesDialogComponent', () => {
  let fixture: ComponentFixture<GrupoEntidadesDialogComponent>;
  let http: HttpTestingController;
  const state = () => fixture.componentInstance as unknown as Internals;

  const E1 = '00000000-0000-0000-0000-000000000001';
  const E2 = '00000000-0000-0000-0000-000000000002';
  const E3 = '00000000-0000-0000-0000-000000000003';

  const asignadas = envelope([
    { entidadId: E1, descripcion: 'Entidad Uno', conexionActiva: true },
    { entidadId: E2, descripcion: 'Entidad Dos', conexionActiva: false },
  ]);
  const noAsignadas = envelope([{ id: E3, descripcion: 'Entidad Tres' }]);

  const params = (path: string) => {
    const req = http.expectOne((r) => r.url === `${TEST_API_URL}/${path}`);
    expect(req.request.params.get('grupoId')).toBe('10');
    return req;
  };

  function flushListas() {
    params('Entidad/BuscarPorGrupo').flush(asignadas);
    params('Entidad/BuscarNoAsignadasPorGrupo').flush(noAsignadas);
  }

  async function abrir() {
    fixture.componentRef.setInput('grupo', { id: 10, nombreGrupo: 'G', estaActivo: true });
    fixture.detectChanges();
    await fixture.whenStable();
    flushListas();
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [GrupoEntidadesDialogComponent],
      providers: provideTestingBase(),
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(GrupoEntidadesDialogComponent);
  });

  afterEach(() => http.verify());

  it('no consulta nada mientras no haya grupo', () => {
    fixture.detectChanges();
    http.expectNone(() => true);
  });

  it('al abrir carga asignadas y no asignadas, con sus ids Guid', async () => {
    await abrir();
    expect(state().entidades()).toEqual([
      { entidadId: E1, descripcion: 'Entidad Uno', activo: true },
      { entidadId: E2, descripcion: 'Entidad Dos', activo: false },
    ]);
    expect(state().entidadesNoAsignadas()).toEqual([{ id: E3, descripcion: 'Entidad Tres' }]);
  });

  it('agregar: POST AgregarEntidad con grupoId y entidadId y recarga ambas listas', async () => {
    await abrir();
    state().entidadSeleccionada.set(state().entidadesNoAsignadas()[0]);
    state().agregarEntidad();

    const req = http.expectOne(`${TEST_API_URL}/Grupo/AgregarEntidad`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ grupoId: 10, entidadId: E3 });
    req.flush(envelope(null));
    expect(state().entidadSeleccionada()).toBeNull();
    flushListas();
  });

  it('interruptor ON agrega; OFF quita (DELETE con cuerpo); luego recarga las asignadas', async () => {
    await abrir();
    const [uno, dos] = state().entidades();

    state().toggleEntidad(dos, true);
    const alta = http.expectOne(`${TEST_API_URL}/Grupo/AgregarEntidad`);
    expect(alta.request.method).toBe('POST');
    expect(alta.request.body).toEqual({ grupoId: 10, entidadId: E2 });
    alta.flush(envelope(null));
    params('Entidad/BuscarPorGrupo').flush(asignadas);

    state().toggleEntidad(uno, false);
    const baja = http.expectOne(`${TEST_API_URL}/Grupo/QuitarEntidad`);
    expect(baja.request.method).toBe('DELETE');
    expect(baja.request.body).toEqual({ grupoId: 10, entidadId: E1 });
    baja.flush(envelope(null));
    params('Entidad/BuscarPorGrupo').flush(asignadas);
  });

  it('si falla una operación avisa y recarga para reflejar el estado real', async () => {
    const add = vi.spyOn(TestBed.inject(MessageService), 'add');
    await abrir();
    state().toggleEntidad(state().entidades()[0], false);
    http
      .expectOne(`${TEST_API_URL}/Grupo/QuitarEntidad`)
      .flush({ message: 'No permitido' }, { status: 409, statusText: 'Conflict' });
    expect(add).toHaveBeenLastCalledWith(
      expect.objectContaining({ severity: 'error', detail: 'No permitido' }),
    );
    flushListas();
  });

  it('emite closed cuando el diálogo se oculta', async () => {
    await abrir();
    let cerrado = 0;
    fixture.componentInstance.closed.subscribe(() => cerrado++);
    const dialog = fixture.debugElement.children[0].componentInstance as {
      visibleChange: { emit(v: boolean): void };
    };
    dialog.visibleChange.emit(false);
    expect(cerrado).toBe(1);
  });
});
