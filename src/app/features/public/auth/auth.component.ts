import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, DestroyRef, inject, Input, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { LoginRequest, EmailOtpRequest, PhoneOtpRequest, RegisterRequest, ResetPasswordRequest } from '../../../core/models/auth.models';
import { apiErrorMessage } from '../../../core/models/common.models';
import { AuthService } from '../../../core/services/auth.service';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
export type AuthMode = 'login' | 'register' | 'forgot' | 'oauth';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatSnackBarModule,
    MatProgressBarModule
  ],
  templateUrl: './auth.component.html',
  styleUrl: './auth.component.css'
})
export class AuthComponent implements OnInit {
  @Input() mode: AuthMode = 'login';

  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);

  readonly loading = signal(false);
  readonly activeTab = signal<'password' | 'email' | 'phone'>('password');
  readonly emailOtpSent = signal(false);
  readonly phoneOtpSent = signal(false);
  readonly registrationOtpSent = signal(false);
  readonly resetOtpSent = signal(false);
  readonly errorMessage = signal('');
  readonly infoMessage = signal('');
  readonly registeredEmail = signal('');
  readonly googleAvailable = signal(false);

  readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  readonly emailOtpForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    otp: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(8)]]
  });

  readonly phoneOtpForm = this.fb.nonNullable.group({
    phoneNumber: ['', [Validators.required, Validators.maxLength(30)]],
    otp: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(8)]]
  });

  readonly registerForm = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    phoneNumber: ['', [Validators.maxLength(30)]],
    countryCode: ['+91'],
    password: ['', [Validators.required, Validators.minLength(8)]]
  });

  readonly registerOtpForm = this.fb.nonNullable.group({
    otp: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(8)]]
  });

  readonly forgotEmailForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]]
  });

  readonly resetForm = this.fb.nonNullable.group({
    otp: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(8)]],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]]
  });

  ngOnInit(): void {
    this.route.data
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(data => {
        const routeMode = data['mode'] as AuthMode | undefined;
        if (routeMode) this.mode = routeMode;
      });

    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => {
        const error = params.get('error');
        if (error) {
          this.errorMessage.set(error);
        }
      });

    if (this.mode === 'oauth') {
      this.completeGoogleLogin();
    }
  }

  setTab(tab: 'password' | 'email' | 'phone'): void {
    this.activeTab.set(tab);
    this.errorMessage.set('');
    this.infoMessage.set('');
  }

  login(): void {
    if (this.loginForm.invalid || this.loading()) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    const body: LoginRequest = this.loginForm.getRawValue();

    this.auth.login(body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.showSuccess('Welcome back!');
          this.navigateAfterLogin();
        },
        error: err => this.handleError(err)
      });
  }

  sendEmailOtp(): void {
    const emailControl = this.emailOtpForm.controls.email;

    if (emailControl.invalid || this.loading()) {
      emailControl.markAsTouched();
      return;
    }

    this.loading.set(true);

    this.auth.sendEmailOtp(emailControl.value)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => {
          this.loading.set(false);
          this.emailOtpSent.set(true);
          this.infoMessage.set(response.message || 'Verification code sent.');
          this.showSuccess('Email verification code sent.');
        },
        error: err => this.handleError(err)
      });
  }

  verifyEmailOtp(): void {
    if (this.emailOtpForm.invalid || this.loading()) {
      this.emailOtpForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);

    const body: EmailOtpRequest = this.emailOtpForm.getRawValue();

    this.auth.verifyEmailOtp(body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.showSuccess('Email verified successfully.');
          this.navigateAfterLogin();
        },
        error: err => this.handleError(err)
      });
  }

  sendPhoneOtp(): void {
    const phoneControl = this.phoneOtpForm.controls.phoneNumber;

    if (phoneControl.invalid || this.loading()) {
      phoneControl.markAsTouched();
      return;
    }

    this.loading.set(true);

    this.auth.sendPhoneOtp(phoneControl.value)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => {
          this.loading.set(false);
          this.phoneOtpSent.set(true);
          this.infoMessage.set(response.message || 'Phone verification code sent.');
          this.showSuccess('Phone verification code sent.');
        },
        error: err => this.handleError(err)
      });
  }

  verifyPhoneOtp(): void {
    if (this.phoneOtpForm.invalid || this.loading()) {
      this.phoneOtpForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);

    const body: PhoneOtpRequest = this.phoneOtpForm.getRawValue();

    this.auth.verifyPhoneOtp(body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.showSuccess('Phone verified successfully.');
          this.navigateAfterLogin();
        },
        error: err => this.handleError(err)
      });
  }

  register(): void {
    if (this.registerForm.invalid || this.loading()) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);

    const body: RegisterRequest = this.registerForm.getRawValue();

    this.auth.register(body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.registeredEmail.set(body.email);
          this.registrationOtpSent.set(true);
          this.showSuccess('Account created. Please verify your email.');
          this.auth.sendEmailOtp(body.email)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
              next: response => this.infoMessage.set(
                response.message || 'Verification code sent to your email.'
              ),
              error: err => this.handleError(err)
            });
        },
        error: err => this.handleError(err)
      });
  }

  verifyRegistrationOtp(): void {
    if (this.registerOtpForm.invalid || this.loading()) {
      this.registerOtpForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);

    const body: EmailOtpRequest = {
      email: this.registeredEmail(),
      otp: this.registerOtpForm.controls.otp.value
    };

    this.auth.verifyEmailOtp(body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.showSuccess('Your account is verified!');
          this.navigateAfterLogin();
        },
        error: err => this.handleError(err)
      });
  }

  resendRegistrationOtp(): void {
    if (this.loading() || !this.registeredEmail()) return;

    this.loading.set(true);

    this.auth.sendEmailOtp(this.registeredEmail())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => {
          this.loading.set(false);
          this.infoMessage.set(response.message || 'A new code has been sent.');
          this.showSuccess('Verification code resent.');
        },
        error: err => this.handleError(err)
      });
  }

  requestPasswordReset(): void {
    if (this.forgotEmailForm.invalid || this.loading()) {
      this.forgotEmailForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);

    const email = this.forgotEmailForm.controls.email.value;

    this.auth.forgotPassword(email)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => {
          this.loading.set(false);
          this.registeredEmail.set(email);
          this.resetOtpSent.set(true);
          this.infoMessage.set(response.message || 'Reset code sent.');
          this.showSuccess('Password reset code sent.');
        },
        error: err => this.handleError(err)
      });
  }

  resetPassword(): void {
    if (this.resetForm.invalid || this.loading()) {
      this.resetForm.markAllAsTouched();
      return;
    }

    const { otp, newPassword, confirmPassword } = this.resetForm.getRawValue();

    if (newPassword !== confirmPassword) {
      this.errorMessage.set('Passwords do not match.');
      return;
    }

    this.loading.set(true);

    const body: ResetPasswordRequest = {
      email: this.registeredEmail(),
      otp,
      newPassword
    };

    this.auth.resetPassword(body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => {
          this.loading.set(false);
          this.showSuccess(response.message || 'Password reset successfully.');
          this.router.navigate(['/login']);
        },
        error: err => this.handleError(err)
      });
  }

  continueWithGoogle(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    window.location.href = this.auth.googleLoginUrl();
  }

  private completeGoogleLogin(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const error = this.route.snapshot.queryParamMap.get('error');

    if (error) {
      this.errorMessage.set(error);
      return;
    }

    const hash = window.location.hash;

    if (!hash) {
      this.errorMessage.set('Google authentication did not return a valid session.');
      return;
    }

    const params = new URLSearchParams(hash.replace(/^#/, ''));
    const accessToken = params.get('accessToken');
    const refreshToken = params.get('refreshToken');

    if (!accessToken || !refreshToken) {
      this.errorMessage.set('The authentication response is incomplete.');
      return;
    }

    this.loading.set(true);

    this.auth.completeOAuth(accessToken, refreshToken)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          window.history.replaceState({}, document.title, window.location.pathname);
          this.loading.set(false);
          this.showSuccess('Google login successful.');
          this.navigateAfterLogin();
        },
        error: err => {
          window.history.replaceState({}, document.title, window.location.pathname);
          this.handleError(err);
        }
      });
  }

  private navigateAfterLogin(): void {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');

    if (returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//')) {
      this.router.navigateByUrl(returnUrl);
      return;
    }

    this.router.navigate([
      this.auth.isAdmin() ? '/admin' : '/user'
    ]);
  }

  private handleError(err: unknown): void {
    this.loading.set(false);
    const message = apiErrorMessage(err);
    this.errorMessage.set(message);
    this.snackBar.open(message, 'Close', { duration: 5000 });
  }

  private showSuccess(message: string): void {
    this.errorMessage.set('');
    this.snackBar.open(message, 'Close', { duration: 3500 });
  }
}
