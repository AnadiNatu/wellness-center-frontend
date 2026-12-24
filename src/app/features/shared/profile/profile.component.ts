import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, DestroyRef, PLATFORM_ID, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { UserResponse, GENDERS, Gender, UpdateProfileRequest, ChangePasswordRequest } from '../../../core/models/auth.models';
import { apiErrorMessage } from '../../../core/models/common.models';
import { AuthService } from '../../../core/services/auth.service';
import { UserService } from '../../../core/services/user.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
     CommonModule,
    ReactiveFormsModule,
    MatSnackBarModule,
    MatProgressBarModule
  ],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class ProfileComponent {
 private readonly userService = inject(UserService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly uploading = signal(false);
  readonly deletingPhoto = signal(false);
  readonly changingPassword = signal(false);

  readonly user = signal<UserResponse | null>(null);
  readonly genders = GENDERS;

  readonly photoPreview = signal<string | null>(null);
  readonly selectedPhoto = signal<File | null>(null);

  readonly profileForm = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.maxLength(100)]],
    phoneNumber: ['', [Validators.maxLength(30)]],
    countryCode: [''],
    dateOfBirth: [''],
    gender: ['' as Gender | ''],
    bio: ['', [Validators.maxLength(1000)]],
    address: ['', [Validators.maxLength(255)]],
    city: ['', [Validators.maxLength(100)]],
    state: ['', [Validators.maxLength(100)]],
    country: ['', [Validators.maxLength(100)]],
    postalCode: ['', [Validators.maxLength(20)]]
  });

  readonly passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required]
  });

  constructor() {
    this.loadProfile();
  }

  loadProfile(): void {
    if (this.loading()) return;

    this.loading.set(true);

    this.userService.profile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: user => {
          this.setProfile(user);
          this.loading.set(false);
        },
        error: err => this.handleError(err)
      });
  }

  refreshAccount(): void {
    if (this.loading()) return;

    this.loading.set(true);

    this.auth.me()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: user => {
          this.setProfile(user);
          this.loading.set(false);
          this.success('Account information refreshed.');
        },
        error: err => this.handleError(err)
      });
  }

  private setProfile(user: UserResponse): void {
    this.user.set(user);
    this.photoPreview.set(user.profilePhotoUrl);

    this.profileForm.patchValue({
      firstName: user.firstName,
      lastName: user.lastName,
      phoneNumber: user.phoneNumber ?? '',
      countryCode: user.countryCode ?? '',
      dateOfBirth: user.dateOfBirth ?? '',
      gender: user.gender ?? '',
      bio: user.bio ?? '',
      address: user.address ?? '',
      city: user.city ?? '',
      state: user.state ?? '',
      country: user.country ?? '',
      postalCode: user.postalCode ?? ''
    });
  }

  saveProfile(): void {
    if (this.profileForm.invalid || this.saving()) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const values = this.profileForm.getRawValue();

    const body: UpdateProfileRequest = {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      phoneNumber: values.phoneNumber.trim() || undefined,
      countryCode: values.countryCode.trim() || undefined,
      dateOfBirth: values.dateOfBirth || undefined,
      gender: values.gender || undefined,
      bio: values.bio.trim() || undefined,
      address: values.address.trim() || undefined,
      city: values.city.trim() || undefined,
      state: values.state.trim() || undefined,
      country: values.country.trim() || undefined,
      postalCode: values.postalCode.trim() || undefined
    };

    this.saving.set(true);

    this.userService.update(body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: user => {
          this.setProfile(user);
          this.saving.set(false);
          this.success('Profile updated successfully.');
        },
        error: err => this.handleError(err)
      });
  }

  selectPhoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

    if (!allowedTypes.includes(file.type)) {
      this.error('Only JPEG, PNG and WEBP images are supported.');
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.error('Profile photo must not exceed 5 MB.');
      input.value = '';
      return;
    }

    if (!isPlatformBrowser(this.platformId)) return;

    const previousPreview = this.photoPreview();

    if (previousPreview?.startsWith('blob:')) {
      URL.revokeObjectURL(previousPreview);
    }

    this.selectedPhoto.set(file);
    this.photoPreview.set(URL.createObjectURL(file));
  }

  uploadPhoto(): void {
    const file = this.selectedPhoto();

    if (!file || this.uploading()) return;

    this.uploading.set(true);

    this.userService.uploadPhoto(file)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: user => {
          this.setProfile(user);
          this.selectedPhoto.set(null);
          this.uploading.set(false);
          this.success('Profile photo updated.');
        },
        error: err => this.handleError(err)
      });
  }

  removePhoto(): void {
    if (this.deletingPhoto() || !this.user()?.profilePhotoUrl) return;

    if (!confirm('Are you sure you want to remove your profile photo?')) {
      return;
    }

    this.deletingPhoto.set(true);

    this.userService.deletePhoto()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: user => {
          this.setProfile(user);
          this.selectedPhoto.set(null);
          this.deletingPhoto.set(false);
          this.success('Profile photo removed.');
        },
        error: err => this.handleError(err)
      });
  }

  changePassword(): void {
    if (this.passwordForm.invalid || this.changingPassword()) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    const values = this.passwordForm.getRawValue();

    if (values.newPassword !== values.confirmPassword) {
      this.error('New passwords do not match.');
      return;
    }

    if (values.currentPassword === values.newPassword) {
      this.error('New password must be different from the current password.');
      return;
    }

    const body: ChangePasswordRequest = {
      currentPassword: values.currentPassword,
      newPassword: values.newPassword
    };

    this.changingPassword.set(true);

    this.auth.changePassword(body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => {
          this.changingPassword.set(false);
          this.passwordForm.reset();
          this.success(response.message || 'Password changed successfully.');
        },
        error: err => this.handleError(err)
      });
  }

  private handleError(err: unknown): void {
    this.loading.set(false);
    this.saving.set(false);
    this.uploading.set(false);
    this.deletingPhoto.set(false);
    this.changingPassword.set(false);
    this.error(apiErrorMessage(err));
  }

  private success(message: string): void {
    this.snackBar.open(message, 'Close', { duration: 3500 });
  }

  private error(message: string): void {
    this.snackBar.open(message, 'Close', { duration: 5000 });
  }
}