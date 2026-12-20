import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, shareReplay, switchMap, throwError } from 'rxjs';
// import { environment } from '../../environme';
import { AuthService } from '../services/auth.service';
import { environment } from '../../../environments/environment';
// import { environment } from '../../../environments/environement.production';

// These auth endpoints are public: no token is attached and a 401 is never retried.
const PUBLIC_AUTH_PATHS = [
  '/login', '/register', '/refresh', '/forgot-password', '/reset-password',
  '/send-email-otp', '/verify-email-otp', '/send-phone-otp', '/verify-phone-otp',
];

function isPublicAuthCall(url: string): boolean {
  return PUBLIC_AUTH_PATHS.some(path => url.endsWith(`/api/auth${path}`));
}

function withToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}

// Shared by all requests that hit 401 at the same time, so only ONE refresh call is made.
let refreshInFlight$: Observable<string> | null = null;

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!req.url.startsWith(environment.apiUrl) || isPublicAuthCall(req.url)) {
    return next(req);
  }

  const endSession = (): void => {
    auth.clearSession();
    router.navigate(['/login']);
  };

  return next(withToken(req, auth.accessToken())).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status !== 401) return throwError(() => err);

      // 401 and no refresh token: the session is over.
      if (!auth.refreshToken()) {
        endSession();
        return throwError(() => err);
      }

      refreshInFlight$ ??= auth.refresh().pipe(
        map(r => r.accessToken),
        finalize(() => (refreshInFlight$ = null)),
        shareReplay(1),
      );

      return refreshInFlight$.pipe(
        // Only a failed refresh ends the session. The retried request below is not caught here.
        catchError(refreshErr => {
          endSession();
          return throwError(() => refreshErr);
        }),
        switchMap(newToken => next(withToken(req, newToken))),
      );
    }),
  );
};