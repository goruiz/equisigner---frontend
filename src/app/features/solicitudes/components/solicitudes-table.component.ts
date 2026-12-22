import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { TableLazyLoadEvent, TableModule } from 'primeng/table';
import { TooltipModule } from 'primeng/tooltip';
import { errorDetail } from '../../../core/api/api-error';
import { AccessProfile } from '../../../core/permissions/permissions.models';
import { downloadPdfFromBase64 } from '../../../shared/files/pdf-download';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { EmptyStateComponent } from '../../../shared/ui/empty-state.component';
import { SolicitudEstadoTagComponent } from '../../../shared/ui/solicitud-estado-tag.component';
import {
  DEFAULT_PAGE_SIZE,
  ROWS_PER_PAGE_OPTIONS,
  toPageRequest,
} from '../../../shared/utils/table.utils';
import { SolicitudFiltros, SolicitudItem } from '../models/solicitud.models';
import { SolicitudesService } from '../services/solicitudes.service';

@Component({
  selector: 'app-solicitudes-table',
  imports: [
    DatePipe,
    TableModule,
    ButtonModule,
    TooltipModule,
    EmptyStateComponent,
    SolicitudEstadoTagComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './solicitudes-table.component.html',
  styles: `
    .cell-id {
      max-width: 9rem;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
      font-size: 0.8125rem;
      color: var(--eq-muted);
    }
  `,
})
export class SolicitudesTableComponent {
  private readonly solicitudes = inject(SolicitudesService);
  private readonly notifications = inject(NotificationService);

  /** Filtros elegidos por el usuario. Cada nueva referencia recarga la primera página. */
  readonly filtros = input<SolicitudFiltros>({});
  /** Acceso resuelto del usuario; `null` mientras se consulta. */
  readonly access = input<AccessProfile | null>(null);

  protected readonly items = signal<SolicitudItem[]>([]);
  protected readonly totalRecords = signal(0);
  protected readonly first = signal(0);
  protected readonly rows = signal(DEFAULT_PAGE_SIZE);
  protected readonly loading = signal(false);
  protected readonly rowsPerPageOptions = ROWS_PER_PAGE_OPTIONS;

  /** Evita que una respuesta antigua pise a una más reciente. */
  private requestSeq = 0;

  constructor() {
    effect(() => {
      const filtros = this.filtros();
      const access = this.access();
      if (!access) return;
      untracked(() => this.cargarPrimeraPagina(filtros, access));
    });
  }

  protected onLazyLoad(event: TableLazyLoadEvent): void {
    const { page, pageSize } = toPageRequest(event);
    this.first.set(event.first ?? 0);
    this.rows.set(pageSize);
    this.cargar(page, pageSize);
  }

  protected descargarDocumento(solicitudId: string): void {
    this.solicitudes.descargarDocumento(solicitudId).subscribe({
      next: (documentos) => {
        if (!documentos || documentos.length === 0) {
          this.notifications.warn('Sin documentos', 'No se puede descargar el documento');
          return;
        }
        try {
          documentos.forEach((base64, index) => {
            const nombre =
              documentos.length === 1
                ? `Solicitud_${solicitudId}.pdf`
                : `Solicitud_${solicitudId}_${index + 1}.pdf`;
            downloadPdfFromBase64(base64, nombre);
          });
        } catch {
          this.notifications.error('Error', 'No se pudo descargar el documento');
        }
      },
      error: () => this.notifications.error('Error', 'No se pudo descargar el documento'),
    });
  }

  private cargarPrimeraPagina(filtros: SolicitudFiltros, access: AccessProfile): void {
    this.first.set(0);
    if (access.status !== 'autorizado') {
      // El motivo ya se notificó al resolver el acceso (ver SolicitudesPageComponent).
      this.requestSeq++;
      this.vaciar();
      return;
    }
    this.cargar(1, this.rows(), filtros, access);
  }

  private cargar(
    page: number,
    pageSize: number,
    filtros: SolicitudFiltros = this.filtros(),
    access: AccessProfile | null = this.access(),
  ): void {
    // Aún se está resolviendo el acceso: se cargará cuando esté disponible.
    if (!access) return;

    const seq = ++this.requestSeq;

    if (access.status !== 'autorizado') {
      this.vaciar();
      this.notifications.warn('Acceso restringido', 'No tiene permisos para ver las solicitudes');
      return;
    }

    this.loading.set(true);
    this.solicitudes.getPaged(page, pageSize, { ...filtros, ...access.securityFilters }).subscribe({
      next: (resp) => {
        if (seq !== this.requestSeq) return;
        const data = resp.datos.data;
        this.items.set(data);
        this.totalRecords.set(resp.datos.total ?? data.length);
        this.loading.set(false);
        if (data.length === 0) {
          this.notifications.info(
            'Sin resultados',
            'No se encontraron solicitudes con los filtros aplicados',
          );
        }
      },
      error: (err) => {
        if (seq !== this.requestSeq) return;
        this.vaciar();
        this.loading.set(false);
        this.notifications.error(
          'Error al obtener solicitudes',
          errorDetail(err, 'Error desconocido'),
        );
      },
    });
  }

  private vaciar(): void {
    this.items.set([]);
    this.totalRecords.set(0);
  }
}
