import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FirmaSolicitud } from '../models/firma.models';
import { formatearFecha, vigenciaRestante } from '../utils/firma.utils';

/** Datos de la solicitud para el firmante (identificación y correo ya vienen enmascarados del backend). */
@Component({
  selector: 'app-firma-resumen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="resumen" aria-labelledby="resumen-titulo">
      <h2 id="resumen-titulo" class="resumen__titulo">{{ solicitud().entidad || 'Documento para firmar' }}</h2>
      <dl class="resumen__lista">
        @if (solicitud().nombreFirmante) {
          <div><dt>Firmante</dt><dd>{{ solicitud().nombreFirmante }}</dd></div>
        }
        <div><dt>Identificación</dt><dd>{{ solicitud().identificacionEnmascarada }}</dd></div>
        <div><dt>Correo</dt><dd>{{ solicitud().emailEnmascarado }}</dd></div>
        <div>
          <dt>Vigente hasta</dt>
          <dd>
            {{ vigencia() }}
            @if (restante()) {
              <span class="resumen__chip">{{ restante() }}</span>
            }
          </dd>
        </div>
      </dl>
    </section>
  `,
  styles: `
    .resumen { background: var(--firma-card); border: 1px solid var(--firma-borde); border-radius: var(--firma-radio); padding: 1rem 1.1rem; }
    .resumen__titulo { margin: 0 0 .75rem; font-size: 1.15rem; line-height: 1.3; }
    .resumen__lista { margin: 0; display: grid; gap: .6rem; grid-template-columns: 1fr; }
    .resumen__lista div { display: flex; flex-direction: column; gap: .1rem; }
    dt { font-size: .78rem; letter-spacing: .02em; text-transform: uppercase; color: var(--firma-suave); }
    dd { margin: 0; font-size: 1rem; overflow-wrap: anywhere; }
    .resumen__chip { display: inline-block; margin-left: .4rem; padding: .1rem .55rem; border-radius: 999px; background: var(--firma-aviso-fondo); color: var(--firma-aviso-texto); font-size: .8rem; }
    @media (min-width: 640px) { .resumen__lista { grid-template-columns: 1fr 1fr; } }
  `,
})
export class FirmaResumenComponent {
  readonly solicitud = input.required<FirmaSolicitud>();
  protected readonly vigencia = computed(() => formatearFecha(this.solicitud().fechaVigencia));
  protected readonly restante = computed(() =>
    this.solicitud().estado === 'Pendiente' ? vigenciaRestante(this.solicitud().fechaVigencia) : '',
  );
}
