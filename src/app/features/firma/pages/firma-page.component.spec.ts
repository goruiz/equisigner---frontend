import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { provideTestingBase, TEST_NATIVA_API_URL } from '../../../../testing/test-providers';
import { DOC_ID, GUID, solicitudDePrueba } from '../testing';
import { FirmaPageComponent } from './firma-page.component';

describe('FirmaPageComponent', () => {
  let fixture: ComponentFixture<FirmaPageComponent>;
  let http: HttpTestingController;
  const BASE = `${TEST_NATIVA_API_URL}/firma-publica/${GUID}`;

  const el = () => fixture.nativeElement as HTMLElement;
  const texto = () => el().textContent?.replace(/\s+/g, ' ') ?? '';
  const boton = (etiqueta: string) =>
    [...el().querySelectorAll('button')].find((b) => b.textContent?.includes(etiqueta)) as HTMLButtonElement | undefined;

  async function settle() {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function abrir(guid: string | null = GUID) {
    TestBed.configureTestingModule({
      imports: [FirmaPageComponent],
      providers: [
        provideTestingBase(),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap(guid ? { guid } : {})) } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(FirmaPageComponent);
    await settle();
  }

  /** Atiende la descarga del PDF que dispara el visor al mostrar documentos. */
  async function servirPdf() {
    http.expectOne(`${BASE}/documentos/${DOC_ID}`).flush(new Blob(['%PDF-1.4']));
    await settle();
  }

  async function abrirPendiente(cambios = {}) {
    await abrir();
    http.expectOne(BASE).flush(solicitudDePrueba(cambios));
    await settle();
    await servirPdf();
  }

  async function marcarRevisado() {
    const check = el().querySelector<HTMLInputElement>('input[type=checkbox]')!;
    check.click();
    await settle();
  }

  beforeEach(() => {
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:pdf'), revokeObjectURL: vi.fn() }));
  });
  afterEach(() => {
    http.verify();
    vi.unstubAllGlobals();
  });

  it('muestra el estado de carga mientras espera al servidor', async () => {
    await abrir();
    expect(el().querySelector('[role=status]')?.textContent).toContain('Cargando solicitud');
    http.expectOne(BASE).flush(solicitudDePrueba({ estado: 'Anulada', puedeFirmar: false }));
  });

  it('enlace inexistente (404): mensaje claro, sin formulario', async () => {
    await abrir();
    http.expectOne(BASE).flush({ mensaje: 'x' }, { status: 404, statusText: 'Not Found' });
    await settle();
    expect(texto()).toContain('No encontramos la solicitud');
    expect(boton('Firmar documento')).toBeUndefined();
  });

  it('guid mal formado: no consulta la API', async () => {
    await abrir('abc');
    expect(texto()).toContain('No encontramos la solicitud');
  });

  it('falla del servidor: ofrece reintentar y recupera', async () => {
    await abrir();
    http.expectOne(BASE).flush(null, { status: 500, statusText: 'Error' });
    await settle();
    expect(texto()).toContain('No pudimos cargar la solicitud');
    boton('Reintentar')!.click();
    await settle();
    http.expectOne(BASE).flush(solicitudDePrueba({ estado: 'Vencida', puedeFirmar: false }));
    await settle();
    expect(texto()).toContain('La solicitud venció');
  });

  it('vigencia vencida: informa y no permite firmar', async () => {
    await abrir();
    http.expectOne(BASE).flush(solicitudDePrueba({ estado: 'Vencida', puedeFirmar: false, documentos: [] }));
    await settle();
    expect(texto()).toContain('La solicitud venció');
    expect(boton('Firmar documento')).toBeUndefined();
  });

  it('rechazada y anulada: muestran el estado (y el motivo)', async () => {
    await abrir();
    http.expectOne(BASE).flush(solicitudDePrueba({ estado: 'Rechazada', puedeFirmar: false, documentos: [], motivoRechazo: 'No estoy de acuerdo' }));
    await settle();
    expect(texto()).toContain('Solicitud rechazada');
    expect(texto()).toContain('No estoy de acuerdo');
  });

  it('anulada: ofrece volver al inicio', async () => {
    await abrir();
    http.expectOne(BASE).flush(solicitudDePrueba({ estado: 'Anulada', puedeFirmar: false, documentos: [] }));
    await settle();
    expect(texto()).toContain('Solicitud anulada');
    expect(el().querySelector('[data-testid="volver-inicio"]')?.getAttribute('href')).toBe('/');
  });

  it('ya firmada: confirmación y documento firmado para ver/descargar', async () => {
    await abrir();
    http.expectOne(BASE).flush(solicitudDePrueba({ estado: 'Firmada', puedeFirmar: false, fechaResultado: '2026-12-17T10:00:00' }));
    await settle();
    expect(texto()).toContain('Este documento ya fue firmado');
    await servirPdf();
    expect(texto()).toContain('Descargar PDF');
    expect(boton('Firmar documento')).toBeUndefined();
    const volver = fixture.nativeElement.querySelector('[data-testid="volver-inicio"]');
    expect(volver?.getAttribute('href')).toBe('/');
    expect(volver?.textContent).toContain('Volver al inicio');
  });

  describe('lista para firmar', () => {
    it('resume la solicitud con datos enmascarados y muestra el visor', async () => {
      await abrirPendiente();
      expect(texto()).toContain('Contrato de prueba');
      expect(texto()).toContain('*******678');
      expect(texto()).toContain('a***@ejemplo.test');
      expect(el().querySelector('object')).not.toBeNull();
      expect(texto()).toContain('Abrir documento');
    });

    it('permite volver al inicio sin firmar', async () => {
      await abrirPendiente();
      expect(el().querySelector('[data-testid="volver-inicio"]')?.getAttribute('href')).toBe('/');
    });

    it('el botón Firmar permanece deshabilitado hasta confirmar la revisión', async () => {
      await abrirPendiente();
      expect(boton('Firmar documento')!.disabled).toBe(true);
      expect(texto()).toContain('Marque la confirmación');
      await marcarRevisado();
      expect(boton('Firmar documento')!.disabled).toBe(false);
    });

    it('firma: envía la petición, bloquea el doble clic y muestra la confirmación', async () => {
      await abrirPendiente();
      await marcarRevisado();
      const firmar = boton('Firmar documento')!;
      firmar.click();
      firmar.click();
      await settle();
      expect(boton('Firmando')!.disabled).toBe(true);
      expect(texto()).toContain('no cierre esta página');

      const peticion = http.expectOne(`${BASE}/firmar`);
      expect(peticion.request.body).toEqual({ aceptaTerminos: true });
      peticion.flush({ estado: 'Firmada', fechaResultado: '2026-12-17T10:00:00', mensaje: 'ok' });
      await settle();
      expect(texto()).toContain('Documento firmado');
      expect(texto()).toContain('Su firma se registró correctamente');

      http.expectOne(BASE).flush(solicitudDePrueba({ estado: 'Firmada', puedeFirmar: false }));
      await settle();
      await servirPdf();
    });

    it('error 503: muestra el aviso, no cambia de estado y permite reintentar', async () => {
      await abrirPendiente();
      await marcarRevisado();
      boton('Firmar documento')!.click();
      await settle();
      http.expectOne(`${BASE}/firmar`).flush({ mensaje: 'en curso' }, { status: 503, statusText: 'Service Unavailable' });
      await settle();
      expect(el().querySelector('[role=alert]')?.textContent).toContain('proceso de firma en curso');
      expect(boton('Firmar documento')!.disabled).toBe(false);

      boton('Reintentar')!.click();
      await settle();
      http.expectOne(`${BASE}/firmar`).flush({ estado: 'Firmada', mensaje: 'ok' });
      await settle();
      http.expectOne(BASE).flush(solicitudDePrueba({ estado: 'Firmada', puedeFirmar: false }));
      await settle();
      await servirPdf();
    });

    it('error 400 con mensaje del backend: lo muestra al firmante', async () => {
      await abrirPendiente();
      await marcarRevisado();
      boton('Firmar documento')!.click();
      await settle();
      http.expectOne(`${BASE}/firmar`).flush({ mensaje: 'Ocurrió un error de negocio.' }, { status: 400, statusText: 'Bad Request' });
      await settle();
      expect(el().querySelector('[role=alert]')?.textContent).toContain('Ocurrió un error de negocio.');
      http.expectOne(BASE).flush(solicitudDePrueba());
      await settle();
    });

    it('con OTP requerido: muestra el campo, valida el formato y lo envía', async () => {
      await abrirPendiente({ requiereOtp: true });
      await marcarRevisado();
      expect(el().querySelector('#firma-otp')).not.toBeNull();
      expect(boton('Firmar documento')!.disabled).toBe(true);
      expect(texto()).toContain('Ingrese el código de verificación');

      const campo = el().querySelector<HTMLInputElement>('#firma-otp')!;
      campo.value = '12ab';
      campo.dispatchEvent(new Event('input'));
      campo.dispatchEvent(new Event('blur'));
      await settle();
      expect(campo.value).toBe('12');
      expect(campo.getAttribute('aria-invalid')).toBe('true');
      expect(boton('Firmar documento')!.disabled).toBe(true);

      campo.value = '654321';
      campo.dispatchEvent(new Event('input'));
      await settle();
      expect(boton('Firmar documento')!.disabled).toBe(false);

      boton('Firmar documento')!.click();
      const peticion = http.expectOne(`${BASE}/firmar`);
      expect(peticion.request.body).toEqual({ aceptaTerminos: true, otp: '654321' });
      peticion.flush({ estado: 'Firmada', mensaje: 'ok' });
      await settle();
      http.expectOne(BASE).flush(solicitudDePrueba({ estado: 'Firmada', puedeFirmar: false }));
      await settle();
      await servirPdf();
    });

    it('sin documentos: avisa y no ofrece firmar', async () => {
      await abrir();
      http.expectOne(BASE).flush(solicitudDePrueba({ puedeFirmar: false, documentos: [] }));
      await settle();
      expect(texto()).toContain('no tiene documentos disponibles');
      expect(boton('Firmar documento')).toBeUndefined();
    });

    it('rechazo: pide el motivo, confirma y muestra la solicitud rechazada', async () => {
      await abrirPendiente();
      boton('Rechazar solicitud')!.click();
      await settle();
      const confirmar = boton('Confirmar rechazo')!;
      expect(confirmar.disabled).toBe(true);

      const motivo = el().querySelector<HTMLTextAreaElement>('#rechazo-motivo')!;
      motivo.value = 'Los datos no son correctos';
      motivo.dispatchEvent(new Event('input'));
      await settle();
      expect(confirmar.disabled).toBe(false);

      confirmar.click();
      const peticion = http.expectOne(`${BASE}/rechazar`);
      expect(peticion.request.body).toEqual({ motivo: 'Los datos no son correctos' });
      peticion.flush({ estado: 'Rechazada', mensaje: 'ok' });
      await settle();
      expect(texto()).toContain('Solicitud rechazada');
      expect(texto()).toContain('Los datos no son correctos');
      http.expectOne(BASE).flush(solicitudDePrueba({ estado: 'Rechazada', puedeFirmar: false, documentos: [], motivoRechazo: 'Los datos no son correctos' }));
    });

    it('rechazo: se puede cancelar sin llamar a la API', async () => {
      await abrirPendiente();
      boton('Rechazar solicitud')!.click();
      await settle();
      boton('Cancelar')!.click();
      await settle();
      expect(el().querySelector('app-firma-rechazo')).toBeNull();
      http.expectNone(`${BASE}/rechazar`);
    });

    it('si el PDF no carga, ofrece reintentar', async () => {
      await abrir();
      http.expectOne(BASE).flush(solicitudDePrueba());
      await settle();
      http.expectOne(`${BASE}/documentos/${DOC_ID}`).flush(null, { status: 500, statusText: 'Error' });
      await settle();
      expect(el().querySelector('[role=alert]')?.textContent).toContain('cargar el documento');
      boton('Reintentar')!.click();
      await settle();
      await servirPdf();
    });
  });
});
