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
    <section class="visor" [attr.aria-label]="titulo()">
      @if (documentos().length > 1) {
        <div class="visor__selector" role="group" aria-label="Documentos">
          @for (doc of documentos(); track doc.id; let i = $index) {
            <button type="button" class="visor__tab" [attr.aria-pressed]="i === indice()" (click)="indice.set(i)">
              Documento {{ i + 1 }}
            </button>
          }
        </div>
      }
      <div class="visor__marco">
        @if (cargando()) {
          <p class="visor__estado" role="status"><span class="spinner" aria-hidden="true"></span> Cargando documento…</p>
        } @else if (error()) {
          <div class="visor__estado" role="alert">
            <p>{{ error() }}</p>
            <button type="button" class="btn btn--secundario" (click)="recargar()">Reintentar</button>
          </div>
        } @else if (urlSegura()) {
          <object class="visor__objeto" [data]="urlSegura()" type="application/pdf" [attr.aria-label]="titulo()">
            <p class="visor__estado">Su navegador no puede mostrar el PDF aquí. Use “Abrir documento” o “Descargar PDF”.</p>
          </object>
        }
      </div>
      @if (urlSegura(); as url) {
        <div class="visor__acciones">
          <a class="btn btn--secundario" [href]="url" target="_blank" rel="noopener">Abrir documento</a>
          <a class="btn btn--secundario" [href]="url" [attr.download]="nombreArchivo()">Descargar PDF</a>
        </div>
      }
    </section>
  `,
  styles: `
    .visor { display: grid; gap: .6rem; }
    .visor__selector { display: flex; gap: .4rem; flex-wrap: wrap; }
    .visor__tab { font: inherit; padding: .4rem .8rem; border-radius: 999px; border: 1px solid var(--firma-borde-fuerte); background: #fff; cursor: pointer; min-height: 2.5rem; }
    .visor__tab[aria-pressed='true'] { background: var(--firma-acento); border-color: var(--firma-acento); color: #fff; }
    .visor__marco { border: 1px solid var(--firma-borde); border-radius: var(--firma-radio); background: #e2e8f0; min-height: 22rem; height: 65vh; max-height: 46rem; overflow: hidden; display: grid; }
    .visor__objeto { width: 100%; height: 100%; border: 0; }
    .visor__estado { place-self: center; text-align: center; padding: 1rem; margin: 0; }
    .visor__acciones { display: flex; flex-wrap: wrap; gap: .6rem; }
    .spinner { display: inline-block; width: 1rem; height: 1rem; border: 2px solid var(--firma-borde-fuerte); border-top-color: var(--firma-acento); border-radius: 50%; vertical-align: -.15rem; animation: giro .8s linear infinite; }
    @keyframes giro { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .spinner { animation: none; } }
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
