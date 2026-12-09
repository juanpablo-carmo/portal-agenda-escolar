import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { UrlTree } from '@angular/router';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { firstValueFrom, isObservable, Observable } from 'rxjs';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';
import { authGuard } from './auth.guard';

const API_URL = 'http://localhost:8000/api';
const TOKEN_KEY = 'portal_agenda_token';
const USER_KEY = 'portal_agenda_user';
const user = { id: 7, name: 'Pessoa', email: 'pessoa@example.com', role: 'leitor' as const };

@Component({ standalone: true, template: '' })
class LoginStubComponent {}

describe('JWT authentication', () => {
  let httpTesting: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    const items = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, value),
      removeItem: (key: string) => items.delete(key),
      clear: () => items.clear(),
    });
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'login', component: LoginStubComponent }]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    httpTesting = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });

  afterEach(() => {
    httpTesting.verify();
    TestBed.resetTestingModule();
  });

  it('receives and stores the application JWT after Google login', () => {
    auth.loginWithGoogle('google-code').subscribe();

    const request = httpTesting.expectOne(`${API_URL}/auth/google`);
    expect(request.request.headers.has('Authorization')).toBe(false);
    expect(request.request.body).toEqual({ code: 'google-code' });
    request.flush({ access_token: 'application-jwt', token_type: 'Bearer', expires_in: 3600, user });

    expect(auth.token).toBe('application-jwt');
    expect(JSON.parse(localStorage.getItem(USER_KEY) ?? 'null')).toEqual(user);
  });

  it('adds a bearer token to private API requests and preserves an existing authorization header', () => {
    localStorage.setItem(TOKEN_KEY, 'application-jwt');
    const client = TestBed.inject(HttpClient);

    client.get(`${API_URL}/agendas`).subscribe();
    httpTesting.expectOne((request) => request.url.endsWith('/agendas'))
      .flush([]);

    client.get(`${API_URL}/agendas`, { headers: { Authorization: 'Bearer custom-token' } }).subscribe();
    const request = httpTesting.expectOne((candidate) => candidate.url.endsWith('/agendas'));
    expect(request.request.headers.getAll('Authorization')).toEqual(['Bearer custom-token']);
    request.flush([]);
  });

  it('ends the session after a private request receives 401', () => {
    localStorage.setItem(TOKEN_KEY, 'expired-jwt');
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    const client = TestBed.inject(HttpClient);

    client.get(`${API_URL}/agendas`).subscribe({ error: () => undefined });
    httpTesting.expectOne((request) => request.url.endsWith('/agendas')).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(USER_KEY)).toBeNull();
  });

  it('redirects unauthenticated navigation to login and preserves its destination', async () => {
    const result = await TestBed.runInInjectionContext(() =>
      authGuard({} as never, { url: '/agendas?pagina=2' } as never),
    );
    const tree = (isObservable(result) ? await firstValueFrom(result as Observable<unknown>) : result) as UrlTree;

    expect(tree.toString()).toContain('returnUrl=%2Fagendas%3Fpagina%3D2');
  });

  it('validates a session through the current-user endpoint', async () => {
    localStorage.setItem(TOKEN_KEY, 'valid-jwt');
    expect(auth.token).toBe('valid-jwt');
    const result = TestBed.runInInjectionContext(() => authGuard({} as never, { url: '/agendas' } as never));
    const guardResult = firstValueFrom(result as Observable<unknown>);
    const pending = httpTesting.expectOne(`${API_URL}/auth/me`);
    pending.flush(user);

    expect(await guardResult).toBe(true);
  });

  it('clears local session data on logout', () => {
    localStorage.setItem(TOKEN_KEY, 'application-jwt');
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    auth.logout();

    const request = httpTesting.expectOne(`${API_URL}/auth/logout`);
    request.flush({ message: 'Logged out.' });

    expect(auth.token).toBeNull();
    expect(localStorage.getItem(USER_KEY)).toBeNull();
  });
});
