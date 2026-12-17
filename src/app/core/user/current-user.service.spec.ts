import { TestBed } from '@angular/core/testing';
import { provideTestingBase, stubMemoryLocalStorage } from '../../../testing/test-providers';
import { CurrentUserService, USER_STORAGE_KEY } from './current-user.service';

describe('CurrentUserService', () => {
  const create = (currentUserEmail: string) => {
    TestBed.configureTestingModule({ providers: provideTestingBase({ currentUserEmail }) });
    return TestBed.inject(CurrentUserService);
  };

  beforeEach(() => stubMemoryLocalStorage());
  afterEach(() => vi.unstubAllGlobals());

  it('usa el email del entorno por defecto', () => {
    expect(create('env@test.example').email).toBe('env@test.example');
  });

  it('prefiere el usuario guardado en localStorage (clave userLogged)', () => {
    localStorage.setItem(
      USER_STORAGE_KEY,
      JSON.stringify({ email: 'sso@test.example', nombres: 'Ana' }),
    );
    const service = create('env@test.example');
    expect(service.email).toBe('sso@test.example');
    expect(service.user?.nombres).toBe('Ana');
  });

  it('ignora localStorage inválido o sin email', () => {
    localStorage.setItem(USER_STORAGE_KEY, '{no-json');
    expect(create('env@test.example').email).toBe('env@test.example');
    TestBed.resetTestingModule();
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify({ nombres: 'Sin email' }));
    expect(create('env@test.example').email).toBe('env@test.example');
  });

  it('devuelve vacío y null si no hay ninguna fuente', () => {
    const service = create('');
    expect(service.email).toBe('');
    expect(service.user).toBeNull();
  });

  it('setUser tiene prioridad sobre cualquier otra fuente', () => {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify({ email: 'sso@test.example' }));
    const service = create('env@test.example');
    service.setUser({ email: 'manual@test.example' });
    expect(service.email).toBe('manual@test.example');
    service.setUser(null);
    expect(service.email).toBe('sso@test.example');
  });
});
