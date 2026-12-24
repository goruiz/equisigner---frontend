import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormGroup } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { envelope, provideTestingBase, TEST_API_URL } from '../../../../testing/test-providers';
import { UsuarioFormComponent } from './usuario-form.component';

type Toast = { severity: string; summary: string; detail: string };

describe('UsuarioFormComponent', () => {
  let fixture: ComponentFixture<UsuarioFormComponent>;
  let component: UsuarioFormComponent;
  let http: HttpTestingController;
  let toasts: ReturnType<typeof vi.spyOn>;
  let closed: number;

  const API = `${TEST_API_URL}/UsuarioEntidad`;
  const form = () => (component as unknown as { form: FormGroup }).form;
  const lastToast = () => (toasts.mock.calls.at(-1) as unknown as [Toast])[0];

  async function settle() {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function create(idUsuario: number | null = null) {
    fixture = TestBed.createComponent(UsuarioFormComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('idUsuario', idUsuario);
    component.closed.subscribe(() => closed++);
    fixture.detectChanges();
    http.expectOne(`${API}/PermisosVisualizacion`).flush(
      envelope([
        { id: 1, descripcion: 'Administrador' },
        { id: 2, descripcion: 'Visualizador' },
      ]),
    );
    await settle();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [UsuarioFormComponent],
      providers: provideTestingBase(),
    });
    http = TestBed.inject(HttpTestingController);
    toasts = vi.spyOn(TestBed.inject(MessageService), 'add');
    closed = 0;
  });

  afterEach(() => http.verify());

  const llenar = () =>
    form().patchValue({
      nombres: 'Ana',
      apellidos: 'Pérez',
      email: 'ana@test.example',
      permisoVisualizacionId: 2,
    });

  it('carga los permisos de visualización como opciones', async () => {
    await create();
    expect((component as unknown as { permisos: () => unknown }).permisos()).toEqual([
      { label: 'Administrador', value: 1 },
      { label: 'Visualizador', value: 2 },
    ]);
    expect(form().controls['estaActivo'].value).toBe(true);
  });

  it('avisa si no se pueden cargar los permisos', () => {
    fixture = TestBed.createComponent(UsuarioFormComponent);
    fixture.detectChanges();
    http.expectOne(`${API}/PermisosVisualizacion`).flush({}, { status: 500, statusText: 'Error' });
    expect(lastToast()).toMatchObject({
      severity: 'error',
      detail: 'No se pudieron cargar los permisos',
    });
  });

  describe('validaciones', () => {
    it('formulario vacío: advierte y no envía nada', async () => {
      await create();
      component.guardar();
      expect(lastToast()).toMatchObject({
        severity: 'warn',
        summary: 'Formulario inválido',
        detail: 'Complete los campos obligatorios',
      });
      expect(form().controls['nombres'].touched).toBe(true);
    });

    it('email con formato inválido es rechazado', async () => {
      await create();
      llenar();
      form().patchValue({ email: 'no-es-email' });
      expect(form().controls['email'].errors).toHaveProperty('email');
      component.guardar();
      expect(lastToast().summary).toBe('Formulario inválido');
    });

    it('los nombres y apellidos solo admiten letras', async () => {
      await create();
      llenar();
      form().patchValue({ nombres: 'Juan123' });
      expect(form().controls['nombres'].errors).toHaveProperty('nombre');
      form().patchValue({ nombres: 'María José', apellidos: "O'Connor-Pérez" });
      expect(form().controls['nombres'].errors).toBeNull();
      expect(form().controls['apellidos'].errors).toBeNull();
    });

    it('el correo exige dominio completo', async () => {
      await create();
      llenar();
      form().patchValue({ email: 'usuario@correo' });
      expect(form().controls['email'].valid).toBe(false);
      form().patchValue({ email: 'usuario@correo.com' });
      expect(form().controls['email'].valid).toBe(true);
    });

    it('el permiso es obligatorio', async () => {
      await create();
      llenar();
      form().patchValue({ permisoVisualizacionId: null });
      expect(form().valid).toBe(false);
    });
  });

  describe('creación', () => {
    it('envía el formulario completo, notifica y cierra', async () => {
      await create();
      llenar();
      component.guardar();
      const req = http.expectOne(`${API}/Crear`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({
        nombres: 'Ana',
        apellidos: 'Pérez',
        email: 'ana@test.example',
        permisoVisualizacionId: 2,
        estaActivo: true,
      });
      req.flush(envelope(null));
      expect(lastToast()).toMatchObject({
        severity: 'success',
        detail: 'Usuario creado correctamente',
      });
      expect(closed).toBe(1);
    });

    it('error: muestra el mensaje del servidor y no cierra', async () => {
      await create();
      llenar();
      component.guardar();
      http
        .expectOne(`${API}/Crear`)
        .flush({ message: 'Email duplicado' }, { status: 400, statusText: 'Bad' });
      expect(lastToast()).toMatchObject({ severity: 'error', detail: 'Email duplicado' });
      expect(closed).toBe(0);
    });

    it('error sin mensaje: texto por defecto', async () => {
      await create();
      llenar();
      component.guardar();
      http.expectOne(`${API}/Crear`).flush(null, { status: 500, statusText: 'Error' });
      expect(lastToast().detail).toBe('No se pudo crear el usuario');
    });
  });

  describe('edición', () => {
    const cargar = async () => {
      await create(9);
      const req = http.expectOne((r) => r.url === `${API}/GetById`);
      expect(req.request.params.get('id')).toBe('9');
      req.flush(
        envelope({
          id: 9,
          nombres: 'Luis',
          apellidos: 'Mora',
          email: 'luis@test.example',
          permisoVisualizacionId: 1,
          estaActivo: false,
        }),
      );
      await settle();
    };

    it('carga el usuario en el formulario', async () => {
      await cargar();
      expect(form().getRawValue()).toEqual({
        nombres: 'Luis',
        apellidos: 'Mora',
        email: 'luis@test.example',
        permisoVisualizacionId: 1,
        estaActivo: false,
      });
    });

    it('sin cambios: informa y no llama a la API', async () => {
      await cargar();
      component.guardar();
      expect(lastToast()).toMatchObject({ severity: 'info', summary: 'Sin cambios' });
      expect(closed).toBe(0);
    });

    it('envía solo id y los campos modificados', async () => {
      await cargar();
      form().controls['nombres'].setValue('Luisa');
      form().controls['nombres'].markAsDirty();
      form().controls['estaActivo'].setValue(true);
      form().controls['estaActivo'].markAsDirty();
      component.guardar();
      const req = http.expectOne(`${API}/Actualizar`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual({ id: 9, nombres: 'Luisa', estaActivo: true });
      req.flush(envelope(null));
      expect(lastToast()).toMatchObject({
        severity: 'success',
        detail: 'Usuario actualizado correctamente',
      });
      expect(closed).toBe(1);
    });

    it('error al actualizar: texto por defecto', async () => {
      await cargar();
      form().controls['email'].setValue('otro@test.example');
      form().controls['email'].markAsDirty();
      component.guardar();
      http.expectOne(`${API}/Actualizar`).flush(null, { status: 500, statusText: 'Error' });
      expect(lastToast().detail).toBe('No se pudo actualizar el usuario');
    });

    it('error al cargar el usuario: aviso', async () => {
      await create(3);
      http
        .expectOne((r) => r.url === `${API}/GetById`)
        .flush({}, { status: 404, statusText: 'NF' });
      expect(lastToast()).toMatchObject({ detail: 'No se pudo cargar la información del usuario' });
    });
  });

  it('Cancelar restablece el formulario (activo por defecto) y emite closed', async () => {
    await create();
    llenar();
    component.cerrar();
    expect(closed).toBe(1);
    expect(form().controls['nombres'].value).toBe('');
    expect(form().controls['estaActivo'].value).toBe(true);
  });
});
