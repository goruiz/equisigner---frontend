import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Subscription } from 'rxjs';
import { FirmaDocumento } from '../models/firma.models';
import { FirmaService } from '../services/firma.service';
import { describirErrorFirma } from '../utils/firma.utils';

/**
 * Visor del PDF (embebido con `<object>`) con "Abrir" y "Descargar". Algunos navegadores móviles no muestran PDF embebidos:
 * por eso las acciones de abrir/descargar están siempre disponibles. El PDF se pide con HttpClient y se muestra desde un blob local.
 */
@Component({
  selector: 'app-firma-visor-pdf',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="viewer" [attr.aria-label]="titulo()">
      @if (documentos().length > 1) {
        <div class="segmented" role="group" aria-label="Documentos">
          @for (doc of documentos(); track doc.id; let i = $index) {
            <button
              type="button"
              class="segmented__item"
              [attr.aria-pressed]="i === indice()"
              (click)="indice.set(i)"
            >
              Documento {{ i + 1 }}
            </button>
          }
        </div>
      }
      <div class="viewer__frame">
        @if (cargando()) {
          <p class="viewer__status" role="status">
            <span class="spinner" aria-hidden="true"></span> Cargando documento…
          </p>
        } @else if (error()) {
          <div class="viewer__status" role="alert">
            <p>{{ error() }}</p>
            <button type="button" class="btn btn--secondary" (click)="recargar()">
              Reintentar
            </button>
          </div>
        } @else if (urlSegura()) {
          <object
            class="viewer__object"
            [data]="urlSegura()"
            type="application/pdf"
            [attr.aria-label]="titulo()"
          >
            <p class="viewer__status">
              Su navegador no puede mostrar el PDF aquí. Use “Abrir documento” o “Descargar PDF”.
            </p>
          </object>
        }
      </div>
      @if (urlSegura(); as url) {
        <div class="actions">
          <a class="btn btn--secondary" [href]="url" target="_blank" rel="noopener"
            ><i class="pi pi-external-link" aria-hidden="true"></i> Abrir documento</a
          >
          <a class="btn btn--secondary" [href]="url" [attr.download]="nombreArchivo()"
            ><i class="pi pi-download" aria-hidden="true"></i> Descargar PDF</a
          >
        </div>
      }
    </section>
  `,
})
export class FirmaVisorPdfComponent {
  readonly guid = input.required<string>();
  readonly documentos = input.required<FirmaDocumento[]>();
  readonly titulo = input('Documento');

  private readonly service = inject(FirmaService);
  private readonly sanitizer = inject(DomSanitizer);

  protected readonly indice = signal(0);
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly urlSegura = signal<SafeResourceUrl | null>(null);

  // Igualdad por id: una recarga de la solicitud con los mismos documentos no vuelve a descargar el PDF.
  private readonly actual = computed(() => this.documentos()[this.indice()] ?? null, {
    equal: (a, b) => a?.id === b?.id,
  });
  protected readonly nombreArchivo = computed(() => {
    const doc = this.actual();
    return doc ? `${doc.nombre}.${doc.extension || 'pdf'}` : 'documento.pdf';
  });

  private urlObjeto: string | null = null;
  private suscripcion: Subscription | null = null;
  private peticion = 0;

  constructor() {
    effect(() => {
      const guid = this.guid();
      const doc = this.actual();
      untracked(() => this.cargar(guid, doc));
    });
    inject(DestroyRef).onDestroy(() => {
      this.suscripcion?.unsubscribe();
      this.liberar();
    });
  }

  protected recargar(): void {
    this.cargar(this.guid(), this.actual());
  }

  private cargar(guid: string, doc: FirmaDocumento | null): void {
    this.suscripcion?.unsubscribe();
    this.liberar();
    this.error.set(null);
    if (!doc) return;

    const actual = ++this.peticion;
    this.cargando.set(true);
    this.suscripcion = this.service.obtenerDocumento(guid, doc.id).subscribe({
      next: (blob) => {
        if (actual !== this.peticion) return;
        this.urlObjeto = URL.createObjectURL(blob);
        this.urlSegura.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.urlObjeto));
        this.cargando.set(false);
      },
      error: (e: unknown) => {
        if (actual !== this.peticion) return;
        this.error.set(describirErrorFirma(e, 'documento').mensaje);
        this.cargando.set(false);
      },
    });
  }

  private liberar(): void {
    if (this.urlObjeto) URL.revokeObjectURL(this.urlObjeto);
    this.urlObjeto = null;
    this.urlSegura.set(null);
  }
}
