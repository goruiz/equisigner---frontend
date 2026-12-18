import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { MOTIVO_MAXIMO } from '../utils/firma.utils';

/** Formulario de rechazo con motivo obligatorio y confirmación explícita. */
@Component({
  selector: 'app-firma-rechazo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="rechazo" aria-labelledby="rechazo-titulo">
      <h3 id="rechazo-titulo" class="rechazo__titulo">Rechazar la solicitud</h3>
      <p class="rechazo__texto">Indique el motivo. Al confirmar, la solicitud quedará rechazada y no podrá firmarla después.</p>
      <label for="rechazo-motivo" class="rechazo__etiqueta">Motivo del rechazo</label>
      <textarea
        id="rechazo-motivo"
        class="rechazo__campo"
        rows="3"
        [attr.maxlength]="maximo"
        [value]="motivo()"
        (input)="motivo.set($any($event.target).value)"
      ></textarea>
      <p class="rechazo__contador" aria-live="polite">{{ restantes() }} caracteres disponibles</p>
      <div class="rechazo__acciones">
        <button type="button" class="btn btn--peligro" [disabled]="!valido() || enviando()" (click)="confirmar.emit(motivo().trim())">
          {{ enviando() ? 'Rechazando…' : 'Confirmar rechazo' }}
        </button>
        <button type="button" class="btn btn--secundario" [disabled]="enviando()" (click)="cancelar.emit()">Cancelar</button>
      </div>
    </section>
  `,
  styles: `
    .rechazo { border: 1px solid var(--firma-error-borde); background: var(--firma-error-fondo); border-radius: var(--firma-radio); padding: 1rem; display: grid; gap: .5rem; }
    .rechazo__titulo { margin: 0; font-size: 1.05rem; }
    .rechazo__texto, .rechazo__contador { margin: 0; font-size: .9rem; color: var(--firma-suave); }
    .rechazo__etiqueta { font-weight: 600; }
    .rechazo__campo { font: inherit; padding: .6rem .7rem; border: 1px solid var(--firma-borde-fuerte); border-radius: .6rem; resize: vertical; width: 100%; box-sizing: border-box; }
    .rechazo__acciones { display: flex; flex-wrap: wrap; gap: .6rem; margin-top: .25rem; }
  `,
})
export class FirmaRechazoComponent {
  readonly enviando = input(false);
  readonly confirmar = output<string>();
  readonly cancelar = output<void>();

  protected readonly maximo = MOTIVO_MAXIMO;
  protected readonly motivo = signal('');
  protected readonly valido = computed(() => {
    const largo = this.motivo().trim().length;
    return largo > 0 && largo <= MOTIVO_MAXIMO;
  });
  protected readonly restantes = computed(() => MOTIVO_MAXIMO - this.motivo().length);
}
