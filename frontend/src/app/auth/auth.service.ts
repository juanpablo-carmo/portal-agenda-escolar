import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, finalize, of, shareReplay, tap } from 'rxjs';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: 'pendente' | 'leitor' | 'editor' | 'administrador';
}

interface GoogleLoginResponse {
  access_token: string;
  token_type: 'Bearer';
  expires_in: number;
  user: AuthUser;
}

export interface GoogleAuthConfig {
  clientId: string | null;
}

const API_URL = 'http://localhost:8000/api';
const TOKEN_KEY = 'portal_agenda_token';
const USER_KEY = 'portal_agenda_user';
const USER_CHECK_TTL_MS = 5 * 60 * 1000;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private _cachedUser: AuthUser | null = this._readUser();
  private _verifiedAt = 0;
  private _userRequest$: Observable<AuthUser> | null = null;

  constructor(
    private readonly _http: HttpClient,
    private readonly _router: Router,
  ) {}

  public get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  public get user(): AuthUser | null {
    return this._cachedUser;
  }

  public get isAuthenticated(): boolean {
    return this.token !== null;
  }

  public getGoogleConfig(): Observable<GoogleAuthConfig> {
    return this._http.get<GoogleAuthConfig>(`${API_URL}/auth/config`);
  }

  public getCurrentUser(force = false): Observable<AuthUser> {
    if (!force && this._cachedUser && Date.now() - this._verifiedAt < USER_CHECK_TTL_MS) {
      return of(this._cachedUser);
    }

    if (!this._userRequest$) {
      this._userRequest$ = this._http.get<AuthUser>(`${API_URL}/auth/me`).pipe(
        tap((user) => this._storeUser(user)),
        finalize(() => (this._userRequest$ = null)),
        shareReplay(1),
      );
    }

    return this._userRequest$;
  }

  public loginWithGoogle(code: string): Observable<GoogleLoginResponse> {
    const headers = new HttpHeaders({ 'X-Requested-With': 'XmlHttpRequest' });

    return this._http.post<GoogleLoginResponse>(`${API_URL}/auth/google`, { code }, { headers }).pipe(
      tap((response) => {
        localStorage.setItem(TOKEN_KEY, response.access_token);
        this._storeUser(response.user);
      }),
    );
  }

  public logout(): void {
    const token = this.token;

    this.clearSession();

    if (token) {
      this._http
        .post(`${API_URL}/auth/logout`, {}, { headers: { Authorization: `Bearer ${token}` } })
        .subscribe({ error: () => undefined });
    }
  }

  public handleUnauthorized(): void {
    const returnUrl = this._router.url;

    this._clearStorage();

    if (this._router.getCurrentNavigation() || returnUrl.startsWith('/login')) {
      return;
    }

    void this._router.navigate(['/login'], { queryParams: { returnUrl } });
  }

  public clearSession(): void {
    this._clearStorage();
    void this._router.navigate(['/login']);
  }

  private _clearStorage(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this._cachedUser = null;
    this._verifiedAt = 0;
    this._userRequest$ = null;
  }

  private _storeUser(user: AuthUser): void {
    this._cachedUser = user;
    this._verifiedAt = Date.now();
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  private _readUser(): AuthUser | null {
    try {
      const savedUser = localStorage.getItem(USER_KEY);
      return savedUser ? (JSON.parse(savedUser) as AuthUser) : null;
    } catch {
      localStorage.removeItem(USER_KEY);
      return null;
    }
  }
}
