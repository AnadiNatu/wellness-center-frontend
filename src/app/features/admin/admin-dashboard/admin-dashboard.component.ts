
import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { DashboardResponse, ReportResponse, Segment } from '../../../core/models/activity-log.models';
import { AppointmentStatus } from '../../../core/models/appointment.models';
import { apiErrorMessage } from '../../../core/models/common.models';
import { InsightsService } from '../../../core/services/insight.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatSnackBarModule,
    MatProgressBarModule
  ],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.css'
})
export class AdminDashboardComponent {

  private readonly insights = inject(InsightsService);
  private readonly fb = inject(FormBuilder);
  private readonly snack = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(false);
  readonly refreshing = signal(false);
  readonly loadingReport = signal(false);

  readonly dashboard = signal<DashboardResponse | null>(null);
  readonly segments = signal<Record<string, number>>({});
  readonly report = signal<ReportResponse | null>(null);

  readonly appointmentStatuses: AppointmentStatus[] = [
    'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'COMPLETED'
  ];

  readonly segmentNames: Segment[] = [
    'LOYAL', 'ACTIVE', 'LAPSED', 'NEW_LEAD', 'NEVER_BOOKED'
  ];

  readonly reportForm = this.fb.nonNullable.group({
    from: ['', Validators.required],
    to: ['', Validators.required]
  });

  constructor() {
    this.setDefaultDates();
    this.loadDashboard();
    this.loadSegments();
    this.loadReport();
  }

  private setDefaultDates(): void {
    const today = new Date();
    const from = new Date(today);
    from.setDate(today.getDate() - 29);

    this.reportForm.setValue({
      from: this.toIsoDate(from),
      to: this.toIsoDate(today)
    });
  }

  private toIsoDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  loadDashboard(refresh = false): void {
    if (this.loading()) return;

    this.loading.set(true);
    this.refreshing.set(refresh);

    this.insights.dashboard(refresh)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => {
          this.dashboard.set(data);
          this.loading.set(false);
          this.refreshing.set(false);
        },
        error: err => this.handleError(err)
      });
  }

  loadSegments(): void {
    this.insights.segments()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => this.segments.set(data),
        error: err => this.showError(err)
      });
  }

  loadReport(): void {
    if (this.loadingReport()) return;

    if (this.reportForm.invalid) {
      this.reportForm.markAllAsTouched();
      return;
    }

    const { from, to } = this.reportForm.getRawValue();

    if (from > to) {
      this.error('Start date cannot be after end date.');
      return;
    }

    const fromDate = new Date(`${from}T00:00:00`);
    const toDate = new Date(`${to}T00:00:00`);
    const days = Math.floor(
      (toDate.getTime() - fromDate.getTime()) / 86400000
    ) + 1;

    if (days > 366) {
      this.error('The report date range cannot exceed 366 days.');
      return;
    }

    this.loadingReport.set(true);

    this.insights.reports(from, to)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => {
          this.report.set(data);
          this.loadingReport.set(false);
        },
        error: err => {
          this.loadingReport.set(false);
          this.showError(err);
        }
      });
  }

  statusCount(status: AppointmentStatus): number {
    return this.dashboard()?.appointmentsByStatus?.[status] ?? 0;
  }

  reportStatusCount(status: AppointmentStatus): number {
    return this.report()?.byStatus?.[status] ?? 0;
  }

  segmentCount(segment: Segment): number {
    return this.segments()[segment] ?? 0;
  }

  get maxDailyBookings(): number {
    return Math.max(
      1,
      ...(this.report()?.bookingsPerDay.map(x => x.bookings) ?? [])
    );
  }

  get maxRatingCount(): number {
    const distribution = this.report()?.reviews.ratingDistribution;
    return Math.max(1, ...Object.values(distribution ?? {}));
  }

  ratingCount(rating: number): number {
    return this.report()?.reviews.ratingDistribution[rating] ?? 0;
  }

  ratingWidth(rating: number): number {
    return this.ratingCount(rating) / this.maxRatingCount * 100;
  }

  dailyWidth(bookings: number): number {
    return bookings / this.maxDailyBookings * 100;
  }

  private handleError(err: unknown): void {
    this.loading.set(false);
    this.refreshing.set(false);
    this.showError(err);
  }

  private showError(err: unknown): void {
    this.error(apiErrorMessage(err));
  }

  private error(message: string): void {
    this.snack.open(message, 'Close', { duration: 5000 });
  }

}