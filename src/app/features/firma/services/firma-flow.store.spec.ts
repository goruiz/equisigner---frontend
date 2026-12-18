import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideTestingBase, TEST_NATIVA_API_URL } from '../../../../testing/test-providers';
import { GUID, solicitudDePrueba } from '../testing';
import { FirmaFlowStore } from './firma-flow.store';

describe('FirmaFlowStore', () => {
  let store: FirmaFlowStore;
  let http: HttpTestingController;
  const BASE = `${TEST_NATIVA_API_URL}/firma-publica/${GUID}`;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTestingBase(), FirmaFlowStore] });
    store = TestBed.inject(FirmaFlowStore);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  const cargarPendiente = (cambios = {}) => {
    store.cargar(GUID);
    http.expectOne(BASE).flush(solicitudDePrueba(cambios));
  };

  describe('carga', () => {
    it('empieza en "cargando" y pasa al estado del servidor', () => {
      store.cargar(GUID);
      expect(store.vista()).toBe('cargando');
      http.expectOne(BASE).flush(solicitudDePrueba({ estado: 'Vencida', puedeFirmar: false }));
      expect(store.vista()).toBe('Vencida');
    });

    it('un guid inválido es "no-encontrada" sin llamar a la API', () => {
      store.cargar('no-es-guid');
      expect(store.vista()).toBe('no-encontrada');
      http.expectNone(() => true);
    });

    it('404 => no-encontrada', () => {
      store.cargar(GUID);
      http.expectOne(BASE).flush({ mensaje: 'x' }, { status: 404, statusText: 'Not Found' });
      expect(store.vista()).toBe('no-encontrada');
    });

    it('500 => error-carga reintentable, y reintentar vuelve a pedir', () => {
      store.cargar(GUID);
      http.expectOne(BASE).flush(null, { status: 500, statusText: 'Error' });
      expect(store.vista()).toBe('error-carga');
      expect(store.errorCarga()?.reintentable).toBe(true);
      store.reintentarCarga();
      expect(store.vista()).toBe('cargando');
      http.expectOne(BASE).flush(solicitudDePrueba());
      expect(store.vista()).toBe('Pendiente');
    });

    it('descarta la respuesta de una carga anterior', () => {
      store.cargar(GUID);
      const primera = http.expectOne(BASE);
      store.cargar(GUID);
      const segunda = http.expectOne(BASE);
      segunda.flush(solicitudDePrueba({ estado: 'Firmada', puedeFirmar: false }));
      primera.flush(solicitudDePrueba({ estado: 'Anulada', puedeFirmar: false }));
      expect(store.vista()).toBe('Firmada');
    });
  });

  describe('firmar', () => {
    it('no firma sin la confirmación de revisión', () => {
      cargarPendiente();
      expect(store.puedeFirmar()).toBe(false);
      store.firmar();
      http.expectNone(`${BASE}/firmar`);
    });

    it('con OTP requerido exige 4 a 8 dígitos', () => {
      cargarPendiente({ requiereOtp: true });
      store.revisado.set(true);
      expect(store.puedeFirmar()).toBe(false);
      store.otp.set('12');
      expect(store.puedeFirmar()).toBe(false);
      store.otp.set('123456');
      expect(store.puedeFirmar()).toBe(true);
    });

    it('envía aceptaTerminos y el OTP solo si la entidad lo exige', () => {
      cargarPendiente({ requiereOtp: true });
      store.revisado.set(true);
      store.otp.set('123456');
      store.firmar();
      const req = http.expectOne(`${BASE}/firmar`);
      expect(req.request.body).toEqual({ aceptaTerminos: true, otp: '123456' });
      req.flush({ estado: 'Firmada', mensaje: 'ok' });
      http.expectOne(BASE).flush(solicitudDePrueba({ estado: 'Firmada', puedeFirmar: false }));
    });

    it('sin OTP requerido no lo envía', () => {
      cargarPendiente();
      store.revisado.set(true);
      store.otp.set('999999');
      store.firmar();
      const req = http.expectOne(`${BASE}/firmar`);
      expect(req.request.body).toEqual({ aceptaTerminos: true });
      req.flush({ estado: 'Firmada', mensaje: 'ok' });
      http.expectOne(BASE).flush(solicitudDePrueba({ estado: 'Firmada', puedeFirmar: false }));
    });

    it('bloquea el doble envío: dos llamadas seguidas producen una sola petición', () => {
      cargarPendiente();
      store.revisado.set(true);
      store.firmar();
      store.firmar();
      expect(store.enviando()).toBe('firmar');
      expect(store.puedeFirmar()).toBe(false);
      const req = http.expectOne(`${BASE}/firmar`);
      req.flush({ estado: 'Firmada', mensaje: 'ok' });
      http.expectOne(BASE).flush(solicitudDePrueba({ estado: 'Firmada', puedeFirmar: false }));
    });

    it('éxito: muestra Firmada de inmediato y recarga los documentos firmados', () => {
      cargarPendiente();
      store.revisado.set(true);
      store.firmar();
      http.expectOne(`${BASE}/firmar`).flush({ estado: 'Firmada', fechaResultado: '2026-12-17T10:00:00', mensaje: 'ok' });
      expect(store.enviando()).toBeNull();
      expect(store.vista()).toBe('Firmada');
      expect(store.completadoAhora()).toBe(true);
      expect(store.solicitud()?.documentos).toEqual([]);
      http.expectOne(BASE).flush(solicitudDePrueba({ estado: 'Firmada', puedeFirmar: false, documentos: [{ id: 'f1', nombre: 'firmado', extension: 'pdf' }] }));
      expect(store.solicitud()?.documentos[0].id).toBe('f1');
    });

    it('éxito aunque falle la recarga posterior: conserva el resultado', () => {
      cargarPendiente();
      store.revisado.set(true);
      store.firmar();
      http.expectOne(`${BASE}/firmar`).flush({ estado: 'Firmada', mensaje: 'ok' });
      http.expectOne(BASE).flush(null, { status: 500, statusText: 'Error' });
      expect(store.vista()).toBe('Firmada');
    });

    it('503 (firma en curso): sigue pendiente, mensaje reintentable y permite reintentar', () => {
      cargarPendiente();
      store.revisado.set(true);
      store.firmar();
      http.expectOne(`${BASE}/firmar`).flush({ mensaje: 'en curso' }, { status: 503, statusText: 'Service Unavailable' });
      expect(store.vista()).toBe('Pendiente');
      expect(store.errorAccion()).toMatchObject({ tipo: 'en-curso', reintentable: true });
      expect(store.puedeFirmar()).toBe(true);
      http.expectNone(BASE);
    });

    it('400 de negocio: muestra el mensaje y resincroniza el estado (p. ej. vencida)', () => {
      cargarPendiente();
      store.revisado.set(true);
      store.firmar();
      http.expectOne(`${BASE}/firmar`).flush({ mensaje: 'La solicitud venció; solicite una nueva.' }, { status: 400, statusText: 'Bad Request' });
      expect(store.errorAccion()?.mensaje).toBe('La solicitud venció; solicite una nueva.');
      http.expectOne(BASE).flush(solicitudDePrueba({ estado: 'Vencida', puedeFirmar: false }));
      expect(store.vista()).toBe('Vencida');
    });

    it('error de red: mensaje de conexión reintentable', () => {
      cargarPendiente();
      store.revisado.set(true);
      store.firmar();
      http.expectOne(`${BASE}/firmar`).error(new ProgressEvent('error'));
      expect(store.errorAccion()).toMatchObject({ tipo: 'red', reintentable: true });
      expect(store.enviando()).toBeNull();
    });
  });

  describe('rechazar', () => {
    it('ignora motivos vacíos o demasiado largos', () => {
      cargarPendiente();
      store.rechazar('   ');
      store.rechazar('x'.repeat(301));
      http.expectNone(`${BASE}/rechazar`);
    });

    it('envía el motivo recortado y deja la solicitud rechazada', () => {
      cargarPendiente();
      store.rechazar('  Datos incorrectos ');
      const req = http.expectOne(`${BASE}/rechazar`);
      expect(req.request.body).toEqual({ motivo: 'Datos incorrectos' });
      req.flush({ estado: 'Rechazada', mensaje: 'ok' });
      expect(store.vista()).toBe('Rechazada');
      expect(store.solicitud()?.motivoRechazo).toBe('Datos incorrectos');
      http.expectOne(BASE).flush(solicitudDePrueba({ estado: 'Rechazada', puedeFirmar: false, documentos: [], motivoRechazo: 'Datos incorrectos' }));
    });

    it('bloquea el doble envío', () => {
      cargarPendiente();
      store.rechazar('Motivo');
      store.rechazar('Motivo');
      http.expectOne(`${BASE}/rechazar`).flush({ estado: 'Rechazada', mensaje: 'ok' });
      http.expectOne(BASE).flush(solicitudDePrueba({ estado: 'Rechazada', puedeFirmar: false }));
    });

    it('no rechaza si la solicitud no está pendiente', () => {
      cargarPendiente({ estado: 'Firmada', puedeFirmar: false });
      store.rechazar('Motivo');
      http.expectNone(`${BASE}/rechazar`);
    });

    it('error 400: muestra el mensaje y no cambia a Rechazada', () => {
      cargarPendiente();
      store.rechazar('Motivo');
      http.expectOne(`${BASE}/rechazar`).flush({ mensaje: 'Ya no disponible' }, { status: 400, statusText: 'Bad Request' });
      expect(store.errorAccion()?.mensaje).toBe('Ya no disponible');
      http.expectOne(BASE).flush(solicitudDePrueba());
      expect(store.vista()).toBe('Pendiente');
    });
  });
});
