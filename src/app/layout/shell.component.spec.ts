import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { envelope, provideTestingBase, TEST_API_URL } from '../../testing/test-providers';
import { HttpTestingController } from '@angular/common/http/testing';
import { ShellComponent } from './shell.component';

describe('ShellComponent', () => {
  it('ofrece navegación a las tres pantallas con las rutas originales', async () => {
    TestBed.configureTestingModule({
      imports: [ShellComponent],
      providers: [...provideTestingBase(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(ShellComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const links = Array.from(
      fixture.nativeElement.querySelectorAll('nav a'),
    ) as HTMLAnchorElement[];
    expect(links.map((a) => [a.textContent?.trim(), a.getAttribute('href')])).toEqual([
      ['Consulta de Solicitudes', '/visualizador-solicitudes-equisigner'],
      ['Nueva solicitud', '/nueva-solicitud-equisigner'],
      ['Usuarios Entidad', '/gestion-usuarios-entidad-equisigner'],
      ['Grupos', '/gestion-grupos-equisigner'],
    ]);
    expect(fixture.nativeElement.textContent).toContain('Equisigner');
  });

  it('oculta Usuarios y Grupos cuando el usuario no es administrador', async () => {
    TestBed.configureTestingModule({
      imports: [ShellComponent],
      providers: [...provideTestingBase(), provideRouter([])],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ShellComponent);
    fixture.detectChanges();
    http
      .expectOne((r) => r.url === `${TEST_API_URL}/UsuarioEntidad/ObtenerPermisosByEmail`)
      .flush(
        envelope({
          usuarioId: 2,
          email: 'admin@test.example',
          permiso: { descripcion: 'Visualizador' },
        }),
      );
    await fixture.whenStable();
    fixture.detectChanges();

    const textos = Array.from(
      fixture.nativeElement.querySelectorAll('nav a') as NodeListOf<HTMLElement>,
    ).map((a) => a.textContent?.trim());
    expect(textos).toEqual(['Consulta de Solicitudes', 'Nueva solicitud']);
    expect(fixture.nativeElement.textContent).toContain('Visualizador');
  });
});
