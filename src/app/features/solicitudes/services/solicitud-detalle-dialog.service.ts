import { Injectable, inject } from '@angular/core';
import { DialogService, DynamicDialogRef } from 'primeng/dynamicdialog';
import {
  SolicitudDetalleDialogComponent,
  SolicitudDetalleDialogData,
} from '../components/solicitud-detalle-dialog.component';
import { ParametrosEvento } from '../models/solicitud.models';

/**
 * Abre el diálogo de detalle de una solicitud. Es el punto de entrada para quien conozca el GUID
 * de la solicitud (p. ej. un listado de eventos de notificación, que no forma parte de esta app).
 */
@Injectable({ providedIn: 'root' })
export class SolicitudDetalleDialogService {
  private readonly dialogs = inject(DialogService);

  abrir(guid: string, parametros?: ParametrosEvento | null): DynamicDialogRef | null {
    const data: SolicitudDetalleDialogData = { guid, parametros };
    return this.dialogs.open(SolicitudDetalleDialogComponent, {
      header: `Detalle de Solicitud: ${guid}`,
      styleClass: 'dialog--md',
      closable: true,
      data,
    });
  }
}
