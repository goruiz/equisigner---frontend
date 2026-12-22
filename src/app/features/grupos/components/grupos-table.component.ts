import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { TableLazyLoadEvent, TableModule } from 'primeng/table';
import { TooltipModule } from 'primeng/tooltip';
import { errorDetail } from '../../../core/api/api-error';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { EmptyStateComponent } from '../../../shared/ui/empty-state.component';
import { EstadoTagComponent } from '../../../shared/ui/estado-tag.component';
import {
  DEFAULT_PAGE_SIZE,
  ESTADO_OPTIONS,
  ROWS_PER_PAGE_OPTIONS,
  filterValue,
  toPageRequest,
} from '../../../shared/utils/table.utils';
import { Grupo, GrupoFiltros } from '../models/grupo.models';
import { GruposService } from '../services/grupos.service';

/** Convierte los filtros de columna de PrimeNG en el DTO de filtros del backend. */
export function mapGrupoFilters(filters: TableLazyLoadEvent['filters']): GrupoFiltros {
  const mapped: GrupoFiltros = {};
  const nombreGrupo = filterValue(filters, 'nombreGrupo');
  const estaActivo = filterValue(filters, 'estaActivo');

  if (nombreGrupo) mapped.nombreGrupo = String(nombreGrupo);
  if (estaActivo !== null && estaActivo !== undefined) mapped.estaActivo = Boolean(estaActivo);
  return mapped;
}

@Component({
  selector: 'app-grupos-table',
  imports: [
    TableModule,
    SelectModule,
    ButtonModule,
    TooltipModule,
    EstadoTagComponent,
    EmptyStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './grupos-table.component.html',
})
export class GruposTableComponent {
  private readonly service = inject(GruposService);
  private readonly notifications = inject(NotificationService);

  readonly edit = output<number>();
  readonly remove = output<number>();
  readonly manageEntities = output<Grupo>();
  readonly manageUsers = output<Grupo>();

  protected readonly grupos = signal<Grupo[]>([]);
  protected readonly totalRecords = signal(0);
  protected readonly loading = signal(false);
  protected readonly estadoOptions = ESTADO_OPTIONS;
  protected readonly rowsPerPageOptions = ROWS_PER_PAGE_OPTIONS;
  protected readonly defaultRows = DEFAULT_PAGE_SIZE;

  private request = { page: 1, pageSize: DEFAULT_PAGE_SIZE, filters: {} as GrupoFiltros };
  private requestSeq = 0;

  protected onLazyLoad(event: TableLazyLoadEvent): void {
    this.request = { ...toPageRequest(event), filters: mapGrupoFilters(event.filters) };
    this.loadData();
  }

  /** Recarga los datos con la página y filtros actuales. */
  loadData(): void {
    const seq = ++this.requestSeq;
    const { page, pageSize, filters } = this.request;
    this.loading.set(true);

    this.service.getByFilters(page, pageSize, filters).subscribe({
      next: (resp) => {
        if (seq !== this.requestSeq) return;
        this.grupos.set(resp.datos.data);
        this.totalRecords.set(resp.datos.total ?? resp.datos.data.length);
        this.loading.set(false);
      },
      error: (err) => {
        if (seq !== this.requestSeq) return;
        this.loading.set(false);
        this.notifications.error('Error', errorDetail(err, 'No se pudieron cargar los grupos'));
      },
    });
  }
}
