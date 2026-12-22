import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmationService, MessageService } from 'primeng/api';
import { envelope, provideTestingBase, TEST_API_URL } from '../../../../testing/test-providers';
import { UsuariosEntidadPageComponent } from './usuarios-entidad-page.component';

describe('UsuariosEntidadPageComponent', () => {
  let fixture: ComponentFixture<UsuariosEntidadPageComponent>;
  let http: HttpTestingController;
  const API = `${TEST_API_URL}/UsuarioEntidad`;
  const vacio = envelope({ total: 1, page: 1, pageSize: 10, data: [] });
  const host = () => fixture.nativeElement as HTMLElement;

  async function settle() {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [UsuariosEntidadPageComponent],
      providers: provideTestingBase(),
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(UsuariosEntidadPageComponent);
    await settle();
    http.expectOne(`${API}/GetByFilters`).flush(vacio);
  });

  afterEach(() => http.verify());

  it('muestra el panel "Usuarios Entidad" con el botón Nuevo', () => {
    expect(host().textContent).toContain('Usuarios Entidad');
    expect(host().textContent).toContain('Nuevo');
  });

  it('Nuevo abre el diálogo con el formulario vacío y carga los permisos', async () => {
    (
      Array.from(host().querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Nuevo'),
      ) as HTMLButtonElement
    ).click();
    await settle();
    http
      .expectOne(`${API}/PermisosVisualizacion`)
      .flush(envelope([{ id: 1, descripcion: 'Administrador' }]));
    await settle();
    expect(document.body.textContent).toContain('Nombres *');
    http.expectNone((r) => r.url === `${API}/GetById`);
  });

  it('pedir eliminar abre la confirmación y no borra hasta aceptar', () => {
    const confirm = vi.spyOn(TestBed.inject(ConfirmationService), 'confirm').mockReturnThis();
    (
      fixture.componentInstance as unknown as { confirmarEliminar(id: number): void }
    ).confirmarEliminar(12);
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ header: 'Eliminar usuario' }));
    http.expectNone((r) => r.url === `${API}/Eliminar`);

    confirm.mock.calls[0][0].accept?.();
    http.expectOne((r) => r.url === `${API}/Eliminar`).flush(envelope(null));
    http.expectOne(`${API}/GetByFilters`).flush(vacio);
  });

  it('eliminar: DELETE ?id= y recarga la tabla', () => {
    (fixture.componentInstance as unknown as { eliminar(id: number): void }).eliminar(12);
    const del = http.expectOne((r) => r.url === `${API}/Eliminar`);
    expect(del.request.method).toBe('DELETE');
    expect(del.request.params.get('id')).toBe('12');
    del.flush(envelope(null));
    http.expectOne(`${API}/GetByFilters`).flush(vacio);
  });

  it('eliminar con error: avisa y no recarga', () => {
    const add = vi.spyOn(TestBed.inject(MessageService), 'add');
    (fixture.componentInstance as unknown as { eliminar(id: number): void }).eliminar(12);
    http
      .expectOne((r) => r.url === `${API}/Eliminar`)
      .flush({ message: 'En uso' }, { status: 409, statusText: 'C' });
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'error', detail: 'En uso' }),
    );
  });
});
