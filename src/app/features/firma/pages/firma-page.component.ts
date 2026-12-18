import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Meta } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { FirmaEstadoComponent } from '../components/firma-estado.component';
import { FirmaOtpComponent } from '../components/firma-otp.component';
import { FirmaRechazoComponent } from '../components/firma-rechazo.component';
import { FirmaResumenComponent } from '../components/firma-resumen.component';
import { FirmaVisorPdfComponent } from '../components/firma-visor-pdf.component';
import { FirmaFlowStore } from '../services/firma-flow.store';
import { FirmaPageStyles } from './firma-page.styles';

/**
 * Página pública de firma (`/firmar/:guid`). Mobile-first. El firmante se identifica solo por el Guid del enlace:
 * revisa el PDF, confirma, ingresa el OTP si la entidad lo exige y firma; o rechaza indicando el motivo.
 */
@Component({
  selector: 'app-firma-page',
  imports: [FirmaEstadoComponent, FirmaOtpComponent, FirmaRechazoComponent, FirmaResumenComponent, FirmaVisorPdfComponent],
  providers: [FirmaFlowStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: FirmaPageStyles.encapsulation,
  styles: FirmaPageStyles.css,
  templateUrl: './firma-page.component.html',
})
export class FirmaPageComponent implements OnInit {
  protected readonly store = inject(FirmaFlowStore);
  private readonly route = inject(ActivatedRoute);
  private readonly meta = inject(Meta);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly rechazando = signal(false);

  ngOnInit(): void {
    // Página con un enlace privado: no debe indexarse ni enviar el enlace como "referrer".
    this.meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });
    this.meta.updateTag({ name: 'referrer', content: 'no-referrer' });
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.rechazando.set(false);
      this.store.cargar(params.get('guid'));
    });
  }

  protected alConfirmarRechazo(motivo: string): void {
    this.store.rechazar(motivo);
  }
}
