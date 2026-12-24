import { TestBed } from '@angular/core/testing';
import { DialogService } from 'primeng/dynamicdialog';
import { provideTestingBase } from '../../../../testing/test-providers';
import { SolicitudDetalleDialogComponent } from '../components/solicitud-detalle-dialog.component';
import { SolicitudDetalleDialogService } from './solicitud-detalle-dialog.service';

describe('SolicitudDetalleDialogService', () => {
  it('abre el diálogo con el GUID y los parámetros como datos', () => {
    TestBed.configureTestingModule({ providers: provideTestingBase() });
    const open = vi.spyOn(TestBed.inject(DialogService), 'open').mockReturnValue(null);

    TestBed.inject(SolicitudDetalleDialogService).abrir('g-9', { IDFIRMA: 'g-9' });

    expect(open).toHaveBeenCalledWith(
      SolicitudDetalleDialogComponent,
      expect.objectContaining({
        header: 'Detalle de Solicitud: g-9',
        styleClass: 'dialog--md',
        data: { guid: 'g-9', parametros: { IDFIRMA: 'g-9' } },
      }),
    );
  });
});
