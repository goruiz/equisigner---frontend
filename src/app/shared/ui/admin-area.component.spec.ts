import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  envelope,
  provideTestingBase,
  stubMemoryLocalStorage,
  TEST_API_URL,
} from '../../../testing/test-providers';
import { AdminAreaComponent } from './admin-area.component';

describe('AdminAreaComponent', () => {
  const PERMISOS = `${TEST_API_URL}/UsuarioEntidad/ObtenerPermisosByEmail`;
  let http: HttpTestingController;

  function abrir() {
    stubMemoryLocalStorage();
    TestBed.configureTestingModule({
      imports: [AdminAreaComponent],
      providers: [...provideTestingBase(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AdminAreaComponent);
    fixture.detectChanges();
    return fixture;
  }

  afterEach(() => {
    http.verify();
    vi.unstubAllGlobals();
  });

  it('no muestra nada ni monta el contenido hasta conocer los permisos', async () => {
    const fixture = abrir();
    expect(fixture.nativeElement.textContent.trim()).toBe('');
    http.expectOne((r) => r.url === PERMISOS).flush(envelope(null, 404));
  });

  it('administrador: monta el router-outlet con el contenido de la ruta hija', async () => {
    const fixture = abrir();
    http
      .expectOne((r) => r.url === PERMISOS)
      .flush(
        envelope({
          usuarioId: 1,
          email: 'admin@test.example',
          permiso: { descripcion: 'Administrador' },
        }),
      );
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('router-outlet')).not.toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Necesita ser un administrador');
  });

  it('no administrador: muestra el mensaje de acceso restringido', async () => {
    const fixture = abrir();
    http
      .expectOne((r) => r.url === PERMISOS)
      .flush(
        envelope({
          usuarioId: 2,
          email: 'admin@test.example',
          permiso: { descripcion: 'Visualizador' },
        }),
      );
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Necesita ser un administrador para usar esta vista',
    );
    expect(fixture.nativeElement.querySelector('router-outlet')).toBeNull();
  });

  it('error de permisos: también muestra el mensaje de acceso restringido', async () => {
    const fixture = abrir();
    http.expectOne((r) => r.url === PERMISOS).flush({}, { status: 500, statusText: 'E' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Necesita ser un administrador');
  });
});
