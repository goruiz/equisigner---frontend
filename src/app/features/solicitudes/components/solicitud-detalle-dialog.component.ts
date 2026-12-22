import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { DynamicDialogConfig } from 'primeng/dynamicdialog';
import { ParametrosEvento } from '../models/solicitud.models';
import { SolicitudesService } from '../services/solicitudes.service';

/** Datos que recibe el diálogo mediante `DynamicDialogConfig.data`. */
export interface SolicitudDetalleDialogData {
  guid: string;
  /** Parámetros del evento de origen (IDFIRMA, AGENTE, NOMBRES, POLIZA, ENDOSO, RAMO), si los hay. */
  parametros?: ParametrosEvento | null;
}

interface InfoMensaje {
  guid: string;
  agente: string;
  nombres: string;
  poliza: string;
  endoso: string;
  ramo: string;
}

interface SolicitudVm {
  id: string;
  estado: string;
  entidad: string;
  fechaIngreso: string;
  urlFirma: string | null;
}

/**
 * Detalle de una solicitud Equisigner a partir de su GUID. Se abre con
 * `SolicitudDetalleDialogService.abrir(guid, parametros)`.
 */
@Component({
  selector: 'app-solicitud-detalle-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './solicitud-detalle-dialog.component.html',
  styleUrl: './solicitud-detalle-dialog.component.scss',
})
export class SolicitudDetalleDialogComponent implements OnInit {
  private readonly service = inject(SolicitudesService);
  private readonly config =
    inject<DynamicDialogConfig<SolicitudDetalleDialogData>>(DynamicDialogConfig);

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly infoMensaje = signal<InfoMensaje | null>(null);
  protected readonly solicitud = signal<SolicitudVm | null>(null);

  ngOnInit(): void {
    const { guid, parametros } = this.config.data ?? { guid: '', parametros: null };

    if (parametros) {
      this.infoMensaje.set({
        guid: parametros['IDFIRMA'] ?? '',
        agente: parametros['AGENTE'] ?? '',
        nombres: parametros['NOMBRES'] ?? '',
        poliza: parametros['POLIZA'] ?? '',
        endoso: parametros['ENDOSO'] ?? '',
        ramo: parametros['RAMO'] ?? '',
      });
    }

    if (guid) {
      this.cargar(guid);
    } else {
      this.error.set('GUID no recibido');
    }
  }

  private cargar(guid: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.solicitud.set(null);

    this.service.getByGuid(guid).subscribe({
      next: (resp) => {
        this.loading.set(false);
        const solicitud = resp?.datos?.solicitud;
        if (!solicitud) {
          this.error.set('Solicitud no encontrada');
          return;
        }
        this.solicitud.set({
          id: solicitud.id,
          estado: solicitud.estado.descripcion,
          entidad: solicitud.entidad.descripcion,
          fechaIngreso: solicitud.fechaIngreso,
          urlFirma: solicitud.urlFirma,
        });
      },
      error: () => {
        this.loading.set(false);
        this.error.set('Error al consultar la solicitud');
      },
    });
  }
}
