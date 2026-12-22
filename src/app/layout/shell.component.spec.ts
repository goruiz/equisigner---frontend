import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTestingBase } from '../../testing/test-providers';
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
});
