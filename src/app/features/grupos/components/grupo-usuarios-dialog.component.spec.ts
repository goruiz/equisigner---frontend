import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { envelope, provideTestingBase, TEST_API_URL } from '../../../../testing/test-providers';
import { GrupoUsuarioVM, UsuarioOpcionVM } from '../models/grupo.models';
import { GrupoUsuariosDialogComponent } from './grupo-usuarios-dialog.component';

interface Internals {
  usuarios: () => GrupoUsuarioVM[];
  usuariosNoAsignados: () => UsuarioOpcionVM[];
  usuarioSeleccionado: { (): UsuarioOpcionVM | null; set(v: UsuarioOpcionVM | null): void };
  agregarUsuario(): void;
  toggleUsuario(item: GrupoUsuarioVM, activo: boolean): void;
}

describe('GrupoUsuariosDialogComponent', () => {
  let fixture: ComponentFixture<GrupoUsuariosDialogComponent>;
  let http: HttpTestingController;
  const state = () => fixture.componentInstance as unknown as Internals;

  const asignados = envelope([
    {
      usuarioId: 11,
      nombres: 'Ana',
      apellidos: 'Paz',
      email: 'ana@test.example',
      conexionActiva: true,
    },
  ]);
  const noAsignados = envelope([
    { id: 21, nombres: 'Luis', apellidos: 'Mora', email: 'luis@test.example' },
  ]);

  const params = (path: string) => {
    const req = http.expectOne((r) => r.url === `${TEST_API_URL}/${path}`);
    expect(req.request.params.get('grupoId')).toBe('10');
    return req;
  };

  function flushListas() {
    params('UsuarioEntidad/BuscarPorGrupo').flush(asignados);
    params('UsuarioEntidad/BuscarNoAsignadosPorGrupo').flush(noAsignados);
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
      imports: [GrupoUsuariosDialogComponent],
      providers: provideTestingBase(),
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(GrupoUsuariosDialogComponent);
  });

  afterEach(() => http.verify());

  it('al abrir carga y mapea usuarios asignados y disponibles (nombre completo)', async () => {
    await abrir();
    expect(state().usuarios()).toEqual([
      {
        usuarioId: 11,
        nombres: 'Ana',
        apellidos: 'Paz',
        email: 'ana@test.example',
        nombreCompleto: 'Ana Paz',
        activo: true,
      },
    ]);
    expect(state().usuariosNoAsignados()[0]).toMatchObject({ id: 21, nombreCompleto: 'Luis Mora' });
  });

  it('agregar: POST AgregarUsuario con entidadUsuarioId = id del usuario seleccionado', async () => {
    await abrir();
    state().usuarioSeleccionado.set(state().usuariosNoAsignados()[0]);
    state().agregarUsuario();
    const req = http.expectOne(`${TEST_API_URL}/Grupo/AgregarUsuario`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ grupoId: 10, entidadUsuarioId: 21 });
    req.flush(envelope(null));
    expect(state().usuarioSeleccionado()).toBeNull();
    flushListas();
  });

  it('interruptor: ON agrega, OFF quita (DELETE con cuerpo) usando usuarioId', async () => {
    await abrir();
    const [ana] = state().usuarios();

    state().toggleUsuario(ana, true);
    const alta = http.expectOne(`${TEST_API_URL}/Grupo/AgregarUsuario`);
    expect(alta.request.body).toEqual({ grupoId: 10, entidadUsuarioId: 11 });
    alta.flush(envelope(null));
    params('UsuarioEntidad/BuscarPorGrupo').flush(asignados);

    state().toggleUsuario(ana, false);
    const baja = http.expectOne(`${TEST_API_URL}/Grupo/QuitarUsuario`);
    expect(baja.request.method).toBe('DELETE');
    expect(baja.request.body).toEqual({ grupoId: 10, entidadUsuarioId: 11 });
    baja.flush(envelope(null));
    params('UsuarioEntidad/BuscarPorGrupo').flush(asignados);
  });
});
