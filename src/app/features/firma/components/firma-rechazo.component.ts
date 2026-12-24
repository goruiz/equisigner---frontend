import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { MOTIVO_MAXIMO } from '../utils/firma.utils';

/** Formulario de rechazo con motivo obligatorio y confirmación explícita. */
@Component({
  selector: 'app-firma-rechazo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="panel panel--danger stack" aria-labelledby="rechazo-titulo">
      <h3 id="rechazo-titulo" class="panel__title">Rechazar la solicitud</h3>
      <p class="text-muted">
        Indique el motivo. Al confirmar, la solicitud quedará rechazada y no podrá firmarla después.
      </p>
      <div class="field">
        <label for="rechazo-motivo">Motivo del rechazo</label>
        <textarea
          id="rechazo-motivo"
          class="input"
          rows="3"
          [attr.maxlength]="maximo"
          [value]="motivo()"
          (input)="motivo.set($any($event.target).value)"
        ></textarea>
        <small class="field__hint" aria-live="polite"
          >{{ restantes() }} caracteres disponibles</small
        >
      </div>
      <div class="actions">
        <button
          type="button"
          class="btn btn--danger"
          [disabled]="!valido() || enviando()"
          (click)="confirmar.emit(motivo().trim())"
        >
          {{ enviando() ? 'Rechazando…' : 'Confirmar rechazo' }}
        </button>
        <button
          type="button"
          class="btn btn--secondary"
          [disabled]="enviando()"
          (click)="cancelar.emit()"
        >
          Cancelar
        </button>
      </div>
    </section>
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
