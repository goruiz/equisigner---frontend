import { ChangeDetectionStrategy, Component, computed, model, signal } from '@angular/core';
import { esOtpValido, normalizarOtp } from '../utils/firma.utils';

/** Campo del código de verificación (OTP): numérico, 4 a 8 dígitos. Validación solo de formato; la verifica el flujo de firma. */
@Component({
  selector: 'app-firma-otp',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="otp">
      <label for="firma-otp" class="otp__etiqueta">Código de verificación</label>
      <input
        id="firma-otp"
        class="otp__campo"
        type="text"
        inputmode="numeric"
        autocomplete="one-time-code"
        maxlength="8"
        [value]="valor()"
        [attr.aria-invalid]="mostrarError() ? 'true' : null"
        aria-describedby="firma-otp-ayuda"
        (input)="alCambiar($event)"
        (blur)="tocado.set(true)"
      />
      <p id="firma-otp-ayuda" class="otp__ayuda" [class.otp__ayuda--error]="mostrarError()">
        {{ mostrarError() ? 'Ingrese el código de 4 a 8 dígitos.' : 'Ingrese el código de 4 a 8 dígitos que recibió.' }}
      </p>
    </div>
  `,
  styles: `
    .otp { display: grid; gap: .35rem; }
    .otp__etiqueta { font-weight: 600; }
    .otp__campo { font: inherit; font-size: 1.4rem; letter-spacing: .35em; padding: .65rem .8rem; border: 1px solid var(--firma-borde-fuerte); border-radius: .6rem; max-width: 14rem; background: #fff; color: inherit; }
    .otp__campo[aria-invalid='true'] { border-color: var(--firma-error); }
    .otp__ayuda { margin: 0; font-size: .85rem; color: var(--firma-suave); }
    .otp__ayuda--error { color: var(--firma-error); }
  `,
})
export class FirmaOtpComponent {
  readonly valor = model('');
  protected readonly tocado = signal(false);
  protected readonly mostrarError = computed(() => this.tocado() && !esOtpValido(this.valor()));

  protected alCambiar(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const limpio = normalizarOtp(campo.value);
    if (campo.value !== limpio) campo.value = limpio;
    this.valor.set(limpio);
  }
}
