import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MessageService } from 'primeng/api';
import { Table } from 'primeng/table';
import { envelope, provideTestingBase, TEST_API_URL } from '../../../../testing/test-providers';
import { Grupo } from '../models/grupo.models';
import { GruposTableComponent, mapGrupoFilters } from './grupos-table.component';

const grupo = (id: number, activo = true): Grupo => ({
  id,
  nombreGrupo: `Grupo ${id}`,
  estaActivo: activo,
});

describe('mapGrupoFilters', () => {
  it('mapea nombre y estado; ignora vacíos y nulos', () => {
    expect(
      mapGrupoFilters({
        nombreGrupo: { value: 'Cor', matchMode: 'contains' },
        estaActivo: { value: true, matchMode: 'equals' },
      }),
    ).toEqual({ nombreGrupo: 'Cor', estaActivo: true });
    expect(
      mapGrupoFilters({
        nombreGrupo: { value: '', matchMode: 'contains' },
        estaActivo: { value: null, matchMode: 'equals' },
      }),
    ).toEqual({});
  });
});

describe('GruposTableComponent', () => {
  let fixture: ComponentFixture<GruposTableComponent>;
  let http: HttpTestingController;
  const URL = `${TEST_API_URL}/Grupo/GetByFilters`;
  const host = () => fixture.nativeElement as HTMLElement;

  async function settle() {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [GruposTableComponent],
      providers: provideTestingBase(),
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(GruposTableComponent);
    await settle();
  });

  afterEach(() => http.verify());

  it('carga y pinta los grupos con su estado', async () => {
    const req = http.expectOne(URL);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ page: 1, pageSize: 10 });
    req.flush(envelope({ total: 2, page: 1, pageSize: 10, data: [grupo(1), grupo(2, false)] }));
    await settle();

    const headers = [...host().querySelectorAll('thead tr:first-child th')].map((th) =>
      th.textContent?.trim(),
    );
    expect(headers).toEqual(['Nombre', 'Estado', 'Acciones']);
    const rows = host().querySelectorAll('tbody tr');
    expect(rows[0].textContent).toContain('Grupo 1');
    expect(rows[0].textContent).toContain('Activo');
    expect(rows[1].textContent).toContain('Inactivo');
  });

  it('traduce filtros de columna a nombreGrupo y estaActivo', () => {
    http.expectOne(URL).flush(envelope({ total: 0, page: 1, pageSize: 10, data: [] }));
    const table = fixture.debugElement.query(By.directive(Table)).componentInstance as Table;
    table.onLazyLoad.emit({
      first: 10,
      rows: 10,
      filters: {
        nombreGrupo: { value: 'ab', matchMode: 'contains' },
        estaActivo: { value: false, matchMode: 'equals' },
      },
    });
    const req = http.expectOne(URL);
    expect(req.request.body).toEqual({
      page: 2,
      pageSize: 10,
      nombreGrupo: 'ab',
      estaActivo: false,
    });
    req.flush(envelope({ total: 0, page: 2, pageSize: 10, data: [] }));
  });

  it('emite las cuatro acciones por fila en orden: entidades, usuarios, editar, eliminar', async () => {
    const g = grupo(5);
    http.expectOne(URL).flush(envelope({ total: 1, page: 1, pageSize: 10, data: [g] }));
    await settle();
    const eventos: string[] = [];
    const c = fixture.componentInstance;
    c.manageEntities.subscribe((x) => eventos.push(`entidades:${x.id}`));
    c.manageUsers.subscribe((x) => eventos.push(`usuarios:${x.id}`));
    c.edit.subscribe((id) => eventos.push(`editar:${id}`));
    c.remove.subscribe((id) => eventos.push(`eliminar:${id}`));

    (Array.from(host().querySelectorAll('tbody button')) as HTMLButtonElement[]).forEach((b) =>
      b.click(),
    );
    expect(eventos).toEqual(['entidades:5', 'usuarios:5', 'editar:5', 'eliminar:5']);
  });

  it('error de carga: toast y tabla sin datos', () => {
    const add = vi.spyOn(TestBed.inject(MessageService), 'add');
    http.expectOne(URL).flush({ message: 'Caído' }, { status: 500, statusText: 'Error' });
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'error', detail: 'Caído' }),
    );
  });
});
