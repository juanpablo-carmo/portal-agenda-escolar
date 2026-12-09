import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, finalize, tap } from 'rxjs';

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

@Injectable({ providedIn: 'root' })
export class AuthService {
  private _cachedUser: AuthUser | null = this._readUser();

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

  public getCurrentUser(): Observable<AuthUser> {
    return this._http.get<AuthUser>(`${API_URL}/auth/me`).pipe(
      tap((user) => {
        this._cachedUser = user;
        localStorage.setItem(USER_KEY, JSON.stringify(user));
      }),
    );
  }

  public loginWithGoogle(code: string): Observable<GoogleLoginResponse> {
    const headers = new HttpHeaders({ 'X-Requested-With': 'XmlHttpRequest' });

    return this._http.post<GoogleLoginResponse>(`${API_URL}/auth/google`, { code }, { headers }).pipe(
      tap((response) => {
        localStorage.setItem(TOKEN_KEY, response.access_token);
        localStorage.setItem(USER_KEY, JSON.stringify(response.user));
        this._cachedUser = response.user;
      }),
    );
  }

  public logout(): void {
    const request = this.token
      ? this._http.post(`${API_URL}/auth/logout`, {}).pipe(finalize(() => this.clearSession()))
      : null;

    if (request) {
      request.subscribe({ error: () => undefined });
    } else {
      this.clearSession();
    }
  }

  public clearSession(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this._cachedUser = null;
    void this._router.navigate(['/login']);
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
