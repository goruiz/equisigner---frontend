import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Table } from 'primeng/table';
import { envelope, provideTestingBase, TEST_API_URL } from '../../../../testing/test-providers';
import { mapUsuarioFilters, UsuariosTableComponent } from './usuarios-table.component';

const usuario = (id: number, activo = true) => ({
  id,
  nombres: `Nombre${id}`,
  apellidos: `Apellido${id}`,
  email: `u${id}@test.example`,
  permisoVisualizacionId: 1,
  permisoVisualizacion: { id: 1, descripcion: 'Administrador' },
  estaActivo: activo,
});

describe('mapUsuarioFilters', () => {
  it('mapea los filtros de PrimeNG al DTO del backend', () => {
    expect(
      mapUsuarioFilters({
        nombres: { value: 'Ana', matchMode: 'contains' },
        apellidos: { value: '', matchMode: 'contains' },
        email: { value: 'x@', matchMode: 'contains' },
        estaActivo: { value: false, matchMode: 'equals' },
      }),
    ).toEqual({ nombres: 'Ana', email: 'x@', estaActivo: false });
  });

  it('ignora estado nulo (select limpiado) y filtros ausentes', () => {
    expect(mapUsuarioFilters({ estaActivo: { value: null, matchMode: 'equals' } })).toEqual({});
    expect(mapUsuarioFilters(undefined)).toEqual({});
  });
});

describe('UsuariosTableComponent', () => {
  let fixture: ComponentFixture<UsuariosTableComponent>;
  let http: HttpTestingController;
  const URL = `${TEST_API_URL}/UsuarioEntidad/GetByFilters`;
  const host = () => fixture.nativeElement as HTMLElement;

  async function settle() {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [UsuariosTableComponent],
      providers: provideTestingBase(),
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(UsuariosTableComponent);
    await settle();
  });

  afterEach(() => http.verify());

  it('carga la primera página al iniciar y pinta nombre, email, estado y permiso', async () => {
    const req = http.expectOne(URL);
    expect(req.request.body).toEqual({ page: 1, pageSize: 10 });
    req.flush(envelope({ total: 1, page: 1, pageSize: 10, data: [usuario(1), usuario(2, false)] }));
    await settle();

    const headers = [...host().querySelectorAll('thead tr:first-child th')].map((th) =>
      th.textContent?.trim(),
    );
    expect(headers).toEqual(['Nombres', 'Apellidos', 'Email', 'Estado', 'Permiso', 'Acciones']);
    const rows = host().querySelectorAll('tbody tr');
    expect(rows.length).toBe(2);
    const cells = [...rows[0].querySelectorAll('td')].map((td) => td.textContent?.trim());
    expect(cells.slice(0, 5)).toEqual([
      'Nombre1',
      'Apellido1',
      'u1@test.example',
      'Activo',
      'Administrador',
    ]);
    expect(rows[1].textContent).toContain('Inactivo');
  });

  it('envía página, tamaño y filtros de columna en la carga lazy', async () => {
    http.expectOne(URL).flush(envelope({ total: 0, page: 1, pageSize: 10, data: [] }));
    const table = fixture.debugElement.query(By.directive(Table)).componentInstance as Table;
    table.onLazyLoad.emit({
      first: 20,
      rows: 10,
      filters: {
        nombres: { value: 'Ana', matchMode: 'contains' },
        estaActivo: { value: true, matchMode: 'equals' },
      },
    });
    const req = http.expectOne(URL);
    expect(req.request.body).toEqual({ page: 3, pageSize: 10, nombres: 'Ana', estaActivo: true });
    req.flush(envelope({ total: 0, page: 3, pageSize: 10, data: [] }));
  });

  it('loadData reutiliza la página y filtros actuales', async () => {
    http.expectOne(URL).flush(envelope({ total: 0, page: 1, pageSize: 10, data: [] }));
    fixture.componentInstance.loadData();
    expect(http.expectOne(URL).request.body).toEqual({ page: 1, pageSize: 10 });
  });

  it('emite edit y remove con el id del usuario', async () => {
    http.expectOne(URL).flush(envelope({ total: 1, page: 1, pageSize: 10, data: [usuario(7)] }));
    await settle();
    const ids: string[] = [];
    fixture.componentInstance.edit.subscribe((id) => ids.push(`edit:${id}`));
    fixture.componentInstance.remove.subscribe((id) => ids.push(`remove:${id}`));

    const [editar, eliminar] = Array.from(
      host().querySelectorAll('tbody button'),
    ) as HTMLButtonElement[];
    editar.click();
    eliminar.click();
    expect(ids).toEqual(['edit:7', 'remove:7']);
  });
});
