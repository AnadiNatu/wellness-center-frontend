import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { CustomerSummary, CustomerProfile, ActivityLogResponse, Scope, SCOPES } from '../../../core/models/activity-log.models';
import { AppointmentResponse } from '../../../core/models/appointment.models';
import { UserResponse, PermissionsRequest } from '../../../core/models/auth.models';
import { apiErrorMessage } from '../../../core/models/common.models';
import { ReviewResponse } from '../../../core/models/review.models';
import { InsightsService } from '../../../core/services/insight.service';
import { UserService } from '../../../core/services/user.service';

type CustomerTab = 'PROFILE' | 'BOOKINGS' | 'REVIEWS' | 'ACTIVITY';

@Component({
  selector: 'app-admin-customers',
  standalone: true,
  imports: [
        CommonModule,
    ReactiveFormsModule,
    MatSnackBarModule,
    MatProgressBarModule
  ],
  templateUrl: './admin-customers.component.html',
  styleUrl: './admin-customers.component.css'
})
export class AdminCustomersComponent {
 private readonly insights = inject(InsightsService);
  private readonly users = inject(UserService);
  private readonly fb = inject(FormBuilder);
  private readonly snack = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  readonly mode = signal<'CRM' | 'ACCOUNTS'>('CRM');
  readonly loading = signal(false);
  readonly detailLoading = signal(false);
  readonly savingPermission = signal(false);

  readonly customers = signal<CustomerSummary[]>([]);
  readonly accounts = signal<UserResponse[]>([]);
  readonly total = signal(0);
  readonly page = signal(0);
  readonly pageSize = 20;

  readonly selectedCustomer = signal<CustomerSummary | UserResponse | null>(null);
  readonly customerProfile = signal<CustomerProfile | null>(null);
  readonly accountProfile = signal<UserResponse | null>(null);

  readonly activeTab = signal<CustomerTab>('PROFILE');

  readonly bookings = signal<AppointmentResponse[]>([]);
  readonly reviews = signal<ReviewResponse[]>([]);
  readonly activities = signal<ActivityLogResponse[]>([]);

  readonly scope = signal<Scope>('ALL');
  readonly scopes = SCOPES;

  readonly searchForm = this.fb.nonNullable.group({
    q: ['']
  });

  readonly permissionForm = this.fb.nonNullable.group({
    isActive: [false],
    isApproved: [false],
    isBookingEnabled: [false],
    isReviewEnabled: [false],
    isNotificationEnabled: [false]
  });

  constructor() {
    this.load();
  }

  setMode(mode: 'CRM' | 'ACCOUNTS'): void {
    this.mode.set(mode);
    this.page.set(0);
    this.selectedCustomer.set(null);
    this.load();
  }

  search(): void {
    this.page.set(0);
    this.load();
  }

  load(): void {
    if (this.loading()) return;
    this.loading.set(true);

    if (this.mode() === 'CRM') {
      const q = this.searchForm.controls.q.value.trim();

      this.insights.customers(q || undefined, this.page(), this.pageSize)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: result => {
            this.customers.set(result.items);
            this.total.set(result.total);
            this.loading.set(false);
          },
          error: err => this.handleError(err)
        });
    } else {
      this.users.adminList(this.page(), this.pageSize)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: result => {
            this.accounts.set(result);
            this.total.set(result.length);
            this.loading.set(false);
          },
          error: err => this.handleError(err)
        });
    }
  }

  selectCustomer(customer: CustomerSummary | UserResponse): void {
    this.selectedCustomer.set(customer);
    this.activeTab.set('PROFILE');
    this.customerProfile.set(null);
    this.accountProfile.set(null);
    this.detailLoading.set(true);

    if (this.mode() === 'CRM') {
      this.insights.customer(customer.id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: profile => {
            this.customerProfile.set(profile);
            this.accountProfile.set(profile.user);
            this.setPermissions(profile.user);
            this.detailLoading.set(false);
          },
          error: err => this.handleError(err)
        });
    } else {
      this.users.adminGet(customer.id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: profile => {
            this.accountProfile.set(profile);
            this.setPermissions(profile);
            this.detailLoading.set(false);
          },
          error: err => this.handleError(err)
        });
    }
  }

  onScopeChange(value: string): void {
  if (SCOPES.includes(value as Scope)) {
    this.changeScope(value as Scope);
  }
}

  private setPermissions(user: UserResponse): void {
    this.permissionForm.setValue({
      isActive: user.isActive,
      isApproved: user.isApproved,
      isBookingEnabled: user.isBookingEnabled,
      isReviewEnabled: user.isReviewEnabled,
      isNotificationEnabled: user.isNotificationEnabled
    });
  }

  savePermissions(): void {
    const user = this.accountProfile();
    if (!user || this.savingPermission()) return;

    const current = this.permissionForm.getRawValue();

    const body: PermissionsRequest = {};

    if (current.isActive !== user.isActive) body.isActive = current.isActive;
    if (current.isApproved !== user.isApproved) body.isApproved = current.isApproved;
    if (current.isBookingEnabled !== user.isBookingEnabled) body.isBookingEnabled = current.isBookingEnabled;
    if (current.isReviewEnabled !== user.isReviewEnabled) body.isReviewEnabled = current.isReviewEnabled;
    if (current.isNotificationEnabled !== user.isNotificationEnabled) body.isNotificationEnabled = current.isNotificationEnabled;

    if (Object.keys(body).length === 0) {
      this.error('No permission changes to save.');
      return;
    }

    this.savingPermission.set(true);

    this.users.updatePermissions(user.id, body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: updated => {
          this.accountProfile.set(updated);
          this.setPermissions(updated);
          this.savingPermission.set(false);
          this.success('Customer permissions updated.');
          this.load();
        },
        error: err => this.handleError(err)
      });
  }

  selectTab(tab: CustomerTab): void {
    this.activeTab.set(tab);
    const user = this.accountProfile();
    if (!user) return;

    this.detailLoading.set(true);

    if (tab === 'BOOKINGS') {
      this.insights.customerBookings(user.id, this.scope(), 0, this.pageSize)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: result => {
            this.bookings.set(result.items);
            this.detailLoading.set(false);
          },
          error: err => this.handleError(err)
        });
    }

    if (tab === 'REVIEWS') {
      this.insights.customerReviews(user.id, 0, this.pageSize)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: result => {
            this.reviews.set(result);
            this.detailLoading.set(false);
          },
          error: err => this.handleError(err)
        });
    }

    if (tab === 'ACTIVITY') {
      this.insights.customerActivity(user.id, 0, this.pageSize)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: result => {
            this.activities.set(result);
            this.detailLoading.set(false);
          },
          error: err => this.handleError(err)
        });
    }
  }

  changeScope(scope: Scope): void {
    this.scope.set(scope);
    if (this.activeTab() === 'BOOKINGS') this.selectTab('BOOKINGS');
  }

  previousPage(): void {
    if (this.page() === 0 || this.loading()) return;
    this.page.update(p => p - 1);
    this.load();
  }

  nextPage(): void {
    const currentCount = this.mode() === 'CRM'
      ? this.customers().length : this.accounts().length;

    if ((this.page() + 1) * this.pageSize >= this.total() ||
        currentCount < this.pageSize || this.loading()) return;

    this.page.update(p => p + 1);
    this.load();
  }

  closeDetail(): void {
    this.selectedCustomer.set(null);
    this.customerProfile.set(null);
    this.accountProfile.set(null);
  }

  private handleError(err: unknown): void {
    this.loading.set(false);
    this.detailLoading.set(false);
    this.savingPermission.set(false);
    this.error(apiErrorMessage(err));
  }

  private success(message: string): void {
    this.snack.open(message, 'Close', { duration: 3500 });
  }

  private error(message: string): void {
    this.snack.open(message, 'Close', { duration: 5000 });
  }
}
