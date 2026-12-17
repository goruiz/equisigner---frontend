import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormGroup } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { envelope, provideTestingBase, TEST_API_URL } from '../../../../testing/test-providers';
import { GrupoFormComponent } from './grupo-form.component';

type Toast = { severity: string; summary: string; detail: string };

describe('GrupoFormComponent', () => {
  let fixture: ComponentFixture<GrupoFormComponent>;
  let component: GrupoFormComponent;
  let http: HttpTestingController;
  let toasts: ReturnType<typeof vi.spyOn>;
  let closed: number;

  const API = `${TEST_API_URL}/Grupo`;
  const form = () => (component as unknown as { form: FormGroup }).form;
  const lastToast = () => (toasts.mock.calls.at(-1) as unknown as [Toast])[0];

  async function create(idGrupo: number | null = null) {
    fixture = TestBed.createComponent(GrupoFormComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('idGrupo', idGrupo);
    component.closed.subscribe(() => closed++);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [GrupoFormComponent],
      providers: provideTestingBase(),
    });
    http = TestBed.inject(HttpTestingController);
    toasts = vi.spyOn(TestBed.inject(MessageService), 'add');
    closed = 0;
  });

  afterEach(() => http.verify());

  it('el nombre es obligatorio: advierte y no llama a la API', async () => {
    await create();
    component.guardar();
    expect(lastToast()).toMatchObject({
      severity: 'warn',
      summary: 'Formulario inválido',
      detail: 'Complete el nombre del grupo',
    });
    expect(form().controls['nombreGrupo'].touched).toBe(true);
  });

  it('crea con { nombreGrupo }, notifica y cierra', async () => {
    await create();
    form().patchValue({ nombreGrupo: 'Corredores' });
    component.guardar();
    const req = http.expectOne(`${API}/Crear`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ nombreGrupo: 'Corredores' });
    req.flush(envelope(null));
    expect(lastToast()).toMatchObject({
      severity: 'success',
      detail: 'Grupo creado correctamente',
    });
    expect(closed).toBe(1);
  });

  it('error al crear: usa el mensaje del servidor o el texto por defecto', async () => {
    await create();
    form().patchValue({ nombreGrupo: 'X' });
    component.guardar();
    http
      .expectOne(`${API}/Crear`)
      .flush({ message: 'Nombre repetido' }, { status: 400, statusText: 'Bad' });
    expect(lastToast().detail).toBe('Nombre repetido');

    component.guardar();
    http.expectOne(`${API}/Crear`).flush(null, { status: 500, statusText: 'Error' });
    expect(lastToast().detail).toBe('No se pudo crear el grupo');
    expect(closed).toBe(0);
  });

  it('edición: carga datos.grupo y actualiza con { id, nombreGrupo, estaActivo }', async () => {
    await create(4);
    const get = http.expectOne((r) => r.url === `${API}/GetById`);
    expect(get.request.params.get('id')).toBe('4');
    get.flush(envelope({ grupo: { id: 4, nombreGrupo: 'Antiguo', estaActivo: false } }));
    expect(form().getRawValue()).toEqual({ nombreGrupo: 'Antiguo', estaActivo: false });

    form().patchValue({ nombreGrupo: 'Nuevo nombre', estaActivo: true });
    component.guardar();
    const put = http.expectOne(`${API}/Actualizar`);
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ id: 4, nombreGrupo: 'Nuevo nombre', estaActivo: true });
    put.flush(envelope(null));
    expect(lastToast()).toMatchObject({
      severity: 'success',
      detail: 'Grupo actualizado correctamente',
    });
    expect(closed).toBe(1);
  });

  it('error al actualizar y al cargar muestran los textos por defecto', async () => {
    await create(4);
    http
      .expectOne((r) => r.url === `${API}/GetById`)
      .flush({}, { status: 500, statusText: 'Error' });
    expect(lastToast()).toMatchObject({ severity: 'error', detail: 'No se pudo cargar el grupo' });

    form().patchValue({ nombreGrupo: 'Y' });
    component.guardar();
    http.expectOne(`${API}/Actualizar`).flush(null, { status: 500, statusText: 'Error' });
    expect(lastToast().detail).toBe('No se pudo actualizar el grupo');
  });

  it('Cancelar restablece el formulario y emite closed', async () => {
    await create();
    form().patchValue({ nombreGrupo: 'Z', estaActivo: false });
    component.cerrar();
    expect(closed).toBe(1);
    expect(form().getRawValue()).toEqual({ nombreGrupo: '', estaActivo: true });
  });
});
