import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import {
  envelope,
  provideTestingBase,
  TEST_API_URL,
  TEST_NATIVA_API_URL,
} from '../../../../testing/test-providers';
import { NuevaSolicitudPageComponent } from './nueva-solicitud-page.component';

describe('NuevaSolicitudPageComponent (asistente)', () => {
  let fixture: ComponentFixture<NuevaSolicitudPageComponent>;
  let http: HttpTestingController;

  const el = () => fixture.nativeElement as HTMLElement;
  const texto = () => el().textContent ?? '';
  const titulo = () => el().querySelector('.step-title')?.textContent?.replace(/\s+/g, ' ').trim();
  const campo = (id: string) => el().querySelector<HTMLInputElement>(`#${id}`)!;
  const boton = (etiqueta: string) =>
    [...el().querySelectorAll('button')].find((b) => b.textContent?.includes(etiqueta)) as
      HTMLButtonElement | undefined;

  async function refrescar() {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function escribir(id: string, valor: string) {
    const input = campo(id);
    input.value = valor;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    await refrescar();
  }

  async function siguiente() {
    boton('Siguiente')!.click();
    await refrescar();
  }

  /** Completa el paso 1 con datos válidos (cédula 1710034065). */
  async function paso1Valido() {
    // La entidad se elige por el formulario: el selector de PrimeNG no es práctico en jsdom.
    (
      fixture.componentInstance as unknown as { form: { patchValue(v: object): void } }
    ).form.patchValue({ entidadId: 'e1' });
    await escribir('identificacion', '1710034065');
    await escribir('celular', '0991234567');
    await escribir('email', 'firmante@correo.com');
  }

  /** Simula la elección de un PDF en el paso 2. */
  async function elegirPdf() {
    const input = campo('archivos');
    const archivo = new File(['%PDF-1.4'], 'contrato.pdf', { type: 'application/pdf' });
    Object.defineProperty(input, 'files', { value: [archivo], configurable: true });
    input.dispatchEvent(new Event('change'));
    await refrescar();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [NuevaSolicitudPageComponent],
      providers: [...provideTestingBase(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(NuevaSolicitudPageComponent);
    fixture.detectChanges();
    http
      .expectOne(`${TEST_API_URL}/Entidad/Buscar`)
      .flush(envelope([{ id: 'e1', descripcion: 'Entidad Uno' }]));
    await refrescar();
  });

  afterEach(() => http.verify());

  it('empieza en el paso 1 y no ofrece «Anterior»', () => {
    expect(titulo()).toContain('¿Quién firma?');
    expect(boton('Anterior')).toBeUndefined();
  });

  it('no avanza con el paso 1 vacío y muestra qué falta', async () => {
    await siguiente();
    expect(titulo()).toContain('¿Quién firma?');
    expect(texto()).toContain('Seleccione una entidad.');
    expect(texto()).toContain('Ingrese la cédula (10 dígitos) o el RUC (13 dígitos).');
    expect(texto()).toContain('Ingrese el celular del firmante.');
    expect(texto()).toContain('Ingrese el correo del firmante.');
  });

  it('rechaza cédula, celular y correo mal formados', async () => {
    await paso1Valido();
    await escribir('identificacion', '1710034066'); // dígito verificador incorrecto
    await escribir('celular', '12345');
    await escribir('email', 'firmante@correo');
    await siguiente();

    expect(titulo()).toContain('¿Quién firma?');
    expect(texto()).toContain('Cédula o RUC no válido');
    expect(texto()).toContain('Celular no válido');
    expect(texto()).toContain('Correo no válido');
  });

  it('con datos válidos pasa al paso 2, que exige al menos un PDF', async () => {
    await paso1Valido();
    await siguiente();
    expect(titulo()).toContain('Documentos a firmar');

    await siguiente();
    expect(titulo()).toContain('Documentos a firmar');
    expect(texto()).toContain('Seleccione al menos un PDF.');

    await elegirPdf();
    expect(texto()).toContain('contrato.pdf');
    await siguiente();
    expect(titulo()).toContain('Opciones de envío');
  });

  it('«Anterior» vuelve al paso previo conservando lo escrito y los archivos', async () => {
    await paso1Valido();
    await siguiente();
    await elegirPdf();
    await siguiente();

    boton('Anterior')!.click();
    await refrescar();
    expect(titulo()).toContain('Documentos a firmar');
    expect(texto()).toContain('contrato.pdf');

    boton('Anterior')!.click();
    await refrescar();
    expect(titulo()).toContain('¿Quién firma?');
    expect(campo('identificacion').value).toBe('1710034065');
    expect(campo('celular').value).toBe('0991234567');
    expect(campo('email').value).toBe('firmante@correo.com');
  });

  it('el indicador de pasos permite volver atrás, pero no saltar adelante', async () => {
    await paso1Valido();
    await siguiente();
    const pasos = [...el().querySelectorAll<HTMLButtonElement>('.stepper__button')];
    expect(pasos.map((b) => b.disabled)).toEqual([false, true, true]);

    pasos[0].click();
    await refrescar();
    expect(titulo()).toContain('¿Quién firma?');
  });

  it('en el último paso valida los correos a notificar y resume lo ingresado', async () => {
    await paso1Valido();
    await siguiente();
    await elegirPdf();
    await siguiente();

    expect(texto()).toContain('Entidad Uno');
    expect(texto()).toContain('1710034065');
    await escribir('notificantes', 'ok@correo.com, malo');
    boton('Crear solicitud')!.click();
    await refrescar();

    expect(texto()).toContain('Revise los correos');
    http.expectNone(`${TEST_API_URL.replace('/Gestion', '/api/equisigner')}/solicitud`);
  });

  it('al crear la solicitud abre directamente la página de firma', async () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    await paso1Valido();
    await siguiente();
    await elegirPdf();
    await siguiente();

    boton('Crear solicitud')!.click();
    await refrescar();
    // La lectura del PDF es asíncrona: se espera a que se emita la petición.
    await vi.waitFor(() =>
      http.expectOne(`${TEST_NATIVA_API_URL}/solicitud`).flush({ id: 'abc-123' }),
    );

    expect(navegar).toHaveBeenCalledWith(['/firmar', 'abc-123']);
  });
});
