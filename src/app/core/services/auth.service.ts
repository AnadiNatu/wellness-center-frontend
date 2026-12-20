import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, firstValueFrom, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthResponse, ChangePasswordRequest, EmailOtpRequest, EmailRequest, LoginRequest,
  MessageResponse, PhoneOtpRequest, PhoneRequest, RefreshRequest, RegisterRequest,
  ResetPasswordRequest, UserResponse,
} from '../models/auth.models';
import { PLATFORM_ID} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

const ACCESS_KEY = 'wc_access_token';
const REFRESH_KEY = 'wc_refresh_token';
const USER_KEY = 'wc_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  // getStoredValue(ACCESS_KEY: string): string | null {
  //   throw new Error('Method not implemented.');
  // }
private readonly http = inject(HttpClient);
private readonly platformId = inject(PLATFORM_ID);
private readonly base = `${environment.apiUrl}/api/auth`;

private get isBrowser(): boolean {
  return isPlatformBrowser(this.platformId);
}

readonly accessToken = signal<string | null>(this.getStoredValue(ACCESS_KEY));
readonly refreshToken = signal<string | null>(this.getStoredValue(REFRESH_KEY));
readonly user = signal<UserResponse | null>(this.readStoredUser());

readonly isLoggedIn = computed(() => !!this.accessToken() && !!this.user());
readonly isAdmin = computed(() => this.user()?.role === 'ADMIN');
  // ---------- AuthController ----------

  /** Creates the account and emails an OTP. No session yet: verify the email OTP to log in. */
  register(body: RegisterRequest): Observable<UserResponse> {
    return this.http.post<UserResponse>(`${this.base}/register`, body);
  }

  login(body: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/login`, body).pipe(tap(r => this.setSession(r)));
  }

  refresh(): Observable<AuthResponse> {
    const body: RefreshRequest = { refreshToken: this.refreshToken() ?? '' };
    return this.http.post<AuthResponse>(`${this.base}/refresh`, body).pipe(tap(r => this.setSession(r)));
  }

  /** Always clears the local session, even if the server call fails. */
  logout(): Observable<MessageResponse | null> {
    const refreshToken = this.refreshToken();
    return this.http
      .post<MessageResponse>(`${this.base}/logout`, refreshToken ? { refreshToken } : {})
      .pipe(
        catchError(() => of(null)),
        finalize(() => this.clearSession()),
      );
  }

  sendEmailOtp(email: string): Observable<MessageResponse> {
    const body: EmailRequest = { email };
    return this.http.post<MessageResponse>(`${this.base}/send-email-otp`, body);
  }

  /** Verifies the email and logs the user in. */
  verifyEmailOtp(body: EmailOtpRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/verify-email-otp`, body).pipe(tap(r => this.setSession(r)));
  }

  sendPhoneOtp(phoneNumber: string): Observable<MessageResponse> {
    const body: PhoneRequest = { phoneNumber };
    return this.http.post<MessageResponse>(`${this.base}/send-phone-otp`, body);
  }

  /** Verifies the phone and logs the user in. */
  verifyPhoneOtp(body: PhoneOtpRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/verify-phone-otp`, body).pipe(tap(r => this.setSession(r)));
  }

  forgotPassword(email: string): Observable<MessageResponse> {
    const body: EmailRequest = { email };
    return this.http.post<MessageResponse>(`${this.base}/forgot-password`, body);
  }

  resetPassword(body: ResetPasswordRequest): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${this.base}/reset-password`, body);
  }

  changePassword(body: ChangePasswordRequest): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${this.base}/change-password`, body);
  }

  me(): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.base}/me`).pipe(tap(u => this.updateUser(u)));
  }

  // ---------- Google login ----------

  /** Full-page redirect target for the "Continue with Google" button. */
  googleLoginUrl(): string {
    return `${environment.apiUrl}/oauth2/authorization/google`;
  }

  /** Called on /oauth2/callback with the tokens from the URL hash. Loads the user, then the session is complete. */
  completeOAuth(accessToken: string, refreshToken: string): Observable<UserResponse> {
    this.storeTokens(accessToken, refreshToken);
    return this.me();
  }

  // ---------- session ----------

  /** Runs once at startup: validates a stored session and refreshes the user (and role) from the server. */
  async restoreSession(): Promise<void> {
    if (!this.accessToken()) {
      this.clearSession();
      return;
    }
    try {
      await firstValueFrom(this.me());
    } catch {
      this.clearSession();
    }
  }

  private getStoredValue(key: string): string | null {
  if (!this.isBrowser) {
    return null;
  }

  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

updateUser(user: UserResponse): void {
  if (this.isBrowser) {
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch {
      // Continue updating the in-memory session.
    }
  }

  this.user.set(user);
}

  // updateUser(user: UserResponse): void {
  //   localStorage.setItem(USER_KEY, JSON.stringify(user));
  //   this.user.set(user);
  // }

clearSession(): void {
  if (this.isBrowser) {
    try {
      localStorage.removeItem(ACCESS_KEY);
      localStorage.removeItem(REFRESH_KEY);
      localStorage.removeItem(USER_KEY);
    } catch {
      // Continue clearing the in-memory session.
    }
  }

  this.accessToken.set(null);
  this.refreshToken.set(null);
  this.user.set(null);
}

  private setSession(r: AuthResponse): void {
    this.storeTokens(r.accessToken, r.refreshToken);
    this.updateUser(r.user);
  }

  // private storeTokens(access: string, refresh: string): void {
  //   localStorage.setItem(ACCESS_KEY, access);
  //   localStorage.setItem(REFRESH_KEY, refresh);
  //   this.accessToken.set(access);
  //   this.refreshToken.set(refresh);
  // }

  private storeTokens(access: string, refresh: string): void {
  if (this.isBrowser) {
    try {
      localStorage.setItem(ACCESS_KEY, access);
      localStorage.setItem(REFRESH_KEY, refresh);
    } catch {
      // Tokens remain available in memory for this application session.
    }
  }

  this.accessToken.set(access);
  this.refreshToken.set(refresh);
}

  // private readStoredUser(): UserResponse | null {
  //   try {
  //     const raw = localStorage.getItem(USER_KEY);
  //     return raw ? (JSON.parse(raw) as UserResponse) : null;
  //   } catch {
  //     return null;
  //   }
  // }

  private readStoredUser(): UserResponse | null {
  if (!this.isBrowser) {
    return null;
  }

  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) as UserResponse : null;
  } catch {
    return null;
  }
}
}