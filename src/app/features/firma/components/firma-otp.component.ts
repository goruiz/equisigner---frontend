import { ChangeDetectionStrategy, Component, computed, model, signal } from '@angular/core';
import { esOtpValido, normalizarOtp } from '../utils/firma.utils';

/** Campo del código de verificación (OTP): numérico, 4 a 8 dígitos. Validación solo de formato; la verifica el flujo de firma. */
@Component({
  selector: 'app-firma-otp',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="field">
      <label for="firma-otp">Código de verificación</label>
      <input
        id="firma-otp"
        class="input input--otp"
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
      <p id="firma-otp-ayuda" [class]="mostrarError() ? 'field__error' : 'field__hint'">
        {{
          mostrarError()
            ? 'Ingrese el código de 4 a 8 dígitos.'
            : 'Ingrese el código de 4 a 8 dígitos que recibió.'
        }}
      </p>
    </div>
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
