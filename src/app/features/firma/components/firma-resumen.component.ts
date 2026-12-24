import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FirmaSolicitud } from '../models/firma.models';
import { formatearFecha, vigenciaRestante } from '../utils/firma.utils';

/** Datos de la solicitud para el firmante (identificación y correo ya vienen enmascarados del backend). */
@Component({
  selector: 'app-firma-resumen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card card--pad" aria-labelledby="resumen-titulo">
      <h2 id="resumen-titulo" class="card__title">
        {{ solicitud().entidad || 'Documento para firmar' }}
      </h2>
      <dl class="detail-list">
        @if (solicitud().nombreFirmante) {
          <div>
            <dt>Firmante</dt>
            <dd>{{ solicitud().nombreFirmante }}</dd>
          </div>
        }
        <div>
          <dt>Identificación</dt>
          <dd>{{ solicitud().identificacionEnmascarada }}</dd>
        </div>
        <div>
          <dt>Correo</dt>
          <dd>{{ solicitud().emailEnmascarado }}</dd>
        </div>
        <div>
          <dt>Vigente hasta</dt>
          <dd>
            {{ vigencia() }}
            @if (restante()) {
              <span class="badge badge--warn">{{ restante() }}</span>
            }
          </dd>
        </div>
      </dl>
    </section>
  `,
})
export class FirmaResumenComponent {
  readonly solicitud = input.required<FirmaSolicitud>();
  protected readonly vigencia = computed(() => formatearFecha(this.solicitud().fechaVigencia));
  protected readonly restante = computed(() =>
    this.solicitud().estado === 'Pendiente' ? vigenciaRestante(this.solicitud().fechaVigencia) : '',
  );
}
