import { inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { CanActivateChildFn, CanActivateFn, Router, UrlTree } from '@angular/router';
import { Observable, catchError, map, of } from 'rxjs';
import { AuthService, AuthUser } from './auth.service';

type AuthCheck =
  | { authenticated: true; user: AuthUser }
  | { authenticated: false; redirect: UrlTree };

function checkAuthentication(returnUrl: string): Observable<AuthCheck> {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated) {
    return of<AuthCheck>({
      authenticated: false,
      redirect: router.createUrlTree(['/login'], { queryParams: { returnUrl } }),
    });
  }

  return auth.getCurrentUser().pipe(
    map((user): AuthCheck => ({ authenticated: true, user })),
    catchError((error: unknown) => {
      const cachedUser = auth.user;
      if (!(error instanceof HttpErrorResponse && error.status === 401) && cachedUser) {
        return of<AuthCheck>({ authenticated: true, user: cachedUser });
      }

      auth.handleUnauthorized();
      return of<AuthCheck>({
        authenticated: false,
        redirect: router.createUrlTree(['/login'], { queryParams: { returnUrl } }),
      });
    }),
  );
}

export const authGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  return checkAuthentication(state.url).pipe(
    map((result) => {
      if (!result.authenticated) return result.redirect;
      return result.user.role === 'pendente'
        ? router.createUrlTree(['/aguardando-aprovacao'])
        : true;
    }),
  );
};

export const authChildGuard: CanActivateChildFn = (_route, state) => {
  const router = inject(Router);
  return checkAuthentication(state.url).pipe(
    map((result) => {
      if (!result.authenticated) return result.redirect;
      return result.user.role === 'pendente'
        ? router.createUrlTree(['/aguardando-aprovacao'], { queryParams: { returnUrl: state.url } })
        : true;
    }),
  );
};

export const roleGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const allowedRoles = route.data['roles'] as string[];

  return checkAuthentication(state.url).pipe(
    map((result) => {
      if (!result.authenticated) return result.redirect;
      if (result.user.role === 'pendente') {
        return router.createUrlTree(['/aguardando-aprovacao']);
      }
      return allowedRoles.includes(result.user.role)
        ? true
        : router.createUrlTree(['/list']);
    }),
  );
};

export const pendingAuthGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  return checkAuthentication(state.url).pipe(
    map((result) => {
      if (!result.authenticated) return result.redirect;
      return result.user.role === 'pendente' ? true : router.createUrlTree(['/list']);
    }),
  );
};
