import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { AppointmentResponse, APPOINTMENT_STATUSES, AppointmentStatus, CancelRequest } from '../../../core/models/appointment.models';
import { apiErrorMessage } from '../../../core/models/common.models';
import { ReviewResponse, ReviewRequest, ReviewUpdateRequest } from '../../../core/models/review.models';
import { AppointmentService } from '../../../core/services/appointment.service';
import { ReviewService } from '../../../core/services/review.service';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-my-bookings',
  standalone: true,
  imports: [    CommonModule,
    ReactiveFormsModule,
    MatSnackBarModule,
    MatProgressBarModule,
    MatTabsModule],
  templateUrl: './my-bookings.component.html',
  styleUrl: './my-bookings.component.css'
})
export class MyBookingsComponent {
  private readonly appointments = inject(AppointmentService);
  private readonly reviewsService = inject(ReviewService);
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  readonly loadingBookings = signal(false);
  readonly loadingReviews = signal(false);
  readonly loadingDetail = signal(false);
  readonly cancelling = signal(false);
  readonly submittingReview = signal(false);
  readonly updatingReview = signal(false);

  readonly bookings = signal<AppointmentResponse[]>([]);
  readonly reviews = signal<ReviewResponse[]>([]);

  readonly selectedBooking = signal<AppointmentResponse | null>(null);
  readonly editingReview = signal<ReviewResponse | null>(null);

  readonly statuses = APPOINTMENT_STATUSES;
  readonly selectedStatus = signal<AppointmentStatus | ''>('');

  readonly bookingPage = signal(0);
  readonly reviewPage = signal(0);

  readonly pageSize = 20;

  readonly showCancelForm = signal(false);
  readonly showReviewForm = signal(false);

  readonly cancelForm = this.fb.nonNullable.group({
    reason: ['', Validators.maxLength(500)]
  });

  readonly reviewForm = this.fb.nonNullable.group({
    rating: [5, [Validators.required, Validators.min(1), Validators.max(5)]],
    title: ['', Validators.maxLength(150)],
    comment: ['', Validators.maxLength(2000)]
  });

  readonly editReviewForm = this.fb.nonNullable.group({
    rating: [5, [Validators.required, Validators.min(1), Validators.max(5)]],
    title: ['', Validators.maxLength(150)],
    comment: ['', Validators.maxLength(2000)]
  });

  constructor() {
    this.loadBookings();
    this.loadReviews();
  }

  // ---------------- BOOKINGS ----------------

  loadBookings(): void {
    if (this.loadingBookings()) return;

    this.loadingBookings.set(true);

    this.appointments.myBookings(
      this.selectedStatus() || undefined,
      this.bookingPage(),
      this.pageSize
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => {
          this.bookings.set(data);
          this.loadingBookings.set(false);
        },
        error: err => this.handleError(err)
      });
  }

  // filterStatus(status: AppointmentStatus | ''): void {
  //   this.selectedStatus.set(status);
  //   this.bookingPage.set(0);
  //   this.selectedBooking.set(null);
  //   this.loadBookings();
  // }

  previousBookingsPage(): void {
    if (this.bookingPage() === 0 || this.loadingBookings()) return;

    this.bookingPage.update(page => page - 1);
    this.selectedBooking.set(null);
    this.loadBookings();
  }

  nextBookingsPage(): void {
    if (this.bookings().length < this.pageSize || this.loadingBookings()) return;

    this.bookingPage.update(page => page + 1);
    this.selectedBooking.set(null);
    this.loadBookings();
  }

  openBooking(booking: AppointmentResponse): void {
    if (this.loadingDetail()) return;

    this.loadingDetail.set(true);
    this.showCancelForm.set(false);
    this.showReviewForm.set(false);
    this.cancelForm.reset();
    this.selectedBooking.set(booking);

    this.appointments.one(booking.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: detail => {
          this.selectedBooking.set(detail);
          this.loadingDetail.set(false);
        },
        error: err => {
          this.handleError(err);
          this.selectedBooking.set(null);
        }
      });
  }

  closeDetail(): void {
    this.selectedBooking.set(null);
    this.showCancelForm.set(false);
    this.showReviewForm.set(false);
  }

  toggleCancelForm(): void {
    this.showCancelForm.update(value => !value);
    this.cancelForm.reset();
  }

  cancelBooking(): void {
    const booking = this.selectedBooking();

    if (!booking || this.cancelling()) return;

    if (!['PENDING', 'APPROVED'].includes(booking.appointmentStatus)) {
      return;
    }

    if (!confirm(`Cancel booking ${booking.bookingReference}?`)) {
      return;
    }

    const reason = this.cancelForm.controls.reason.value.trim();

    const body: CancelRequest = {
      reason: reason || undefined
    };

    this.cancelling.set(true);

    this.appointments.cancel(booking.id, body.reason)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: updated => {
          this.selectedBooking.set(updated);
          this.cancelling.set(false);
          this.showCancelForm.set(false);
          this.cancelForm.reset();
          this.success('Booking cancelled successfully.');
          this.loadBookings();
        },
        error: err => this.handleError(err)
      });
  }

  // ---------------- REVIEW SUBMISSION ----------------

  toggleReviewForm(): void {
    this.showReviewForm.update(value => !value);

    if (!this.showReviewForm()) {
      this.reviewForm.reset({
        rating: 5,
        title: '',
        comment: ''
      });
    }
  }

  hasReview(appointmentId: string): boolean {
    return this.reviews().some(
      review => review.appointmentId === appointmentId
    );
  }

  submitReview(): void {
    const booking = this.selectedBooking();

    if (!booking || this.submittingReview()) return;

    if (booking.appointmentStatus !== 'COMPLETED') {
      this.error('Only completed appointments can be reviewed.');
      return;
    }

    if (this.hasReview(booking.id)) {
      this.error('You have already submitted a review for this appointment.');
      return;
    }

    if (this.reviewForm.invalid) {
      this.reviewForm.markAllAsTouched();
      return;
    }

    const values = this.reviewForm.getRawValue();

    const body: ReviewRequest = {
      appointmentId: booking.id,
      rating: values.rating,
      title: values.title.trim() || undefined,
      comment: values.comment.trim() || undefined
    };

    this.submittingReview.set(true);

    this.reviewsService.submit(body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.submittingReview.set(false);
          this.showReviewForm.set(false);

          this.reviewForm.reset({
            rating: 5,
            title: '',
            comment: ''
          });

          this.success('Review submitted. It is now awaiting moderation.');

          this.loadReviews();
        },
        error: err => this.handleError(err)
      });
  }

  // ---------------- MY REVIEWS ----------------

  loadReviews(): void {
    if (this.loadingReviews()) return;

    this.loadingReviews.set(true);

    this.reviewsService.mine(this.reviewPage(), this.pageSize)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => {
          this.reviews.set(data);
          this.loadingReviews.set(false);
        },
        error: err => this.handleError(err)
      });
  }

  previousReviewsPage(): void {
    if (this.reviewPage() === 0 || this.loadingReviews()) return;

    this.reviewPage.update(page => page - 1);
    this.loadReviews();
  }

  nextReviewsPage(): void {
    if (this.reviews().length < this.pageSize || this.loadingReviews()) return;

    this.reviewPage.update(page => page + 1);
    this.loadReviews();
  }

  

  filterStatus(status: string): void {
  const validStatus = APPOINTMENT_STATUSES.includes(
    status as AppointmentStatus
  );

  this.selectedStatus.set(
    validStatus ? status as AppointmentStatus : ''
  );

  this.bookingPage.set(0);
  this.selectedBooking.set(null);
  this.loadBookings();
}

  openEditReview(review: ReviewResponse): void {
    this.editingReview.set(review);

    this.editReviewForm.patchValue({
      rating: review.rating,
      title: review.title ?? '',
      comment: review.comment ?? ''
    });
  }

  closeEditReview(): void {
    this.editingReview.set(null);
    this.editReviewForm.reset({
      rating: 5,
      title: '',
      comment: ''
    });
  }

  updateReview(): void {
    const review = this.editingReview();

    if (!review || this.updatingReview()) return;

    if (this.editReviewForm.invalid) {
      this.editReviewForm.markAllAsTouched();
      return;
    }

    if (!confirm('Editing this review will send it back for moderation. Continue?')) {
      return;
    }

    const values = this.editReviewForm.getRawValue();

    const body: ReviewUpdateRequest = {
      rating: values.rating,
      title: values.title.trim() || undefined,
      comment: values.comment.trim() || undefined
    };

    this.updatingReview.set(true);

    this.reviewsService.update(review.id, body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.updatingReview.set(false);
          this.closeEditReview();
          this.success('Review updated and sent for moderation.');
          this.loadReviews();
        },
        error: err => this.handleError(err)
      });
  }

  // ---------------- HELPERS ----------------

  reviewStatus(review: ReviewResponse): string {
  if (review.isApproved === false && review.isVisible === true) {
    return 'PENDING';
  }

  if (review.isApproved === false && review.isVisible === false) {
    return 'REJECTED';
  }

  if (review.isApproved === true && review.isVisible === false) {
    return 'HIDDEN';
  }

  if (review.isApproved === true && review.isVisible === true) {
    return 'APPROVED';
  }

  return 'UNKNOWN';
}

  private handleError(err: unknown): void {
    this.loadingBookings.set(false);
    this.loadingReviews.set(false);
    this.loadingDetail.set(false);
    this.cancelling.set(false);
    this.submittingReview.set(false);
    this.updatingReview.set(false);

    this.error(apiErrorMessage(err));
  }

  private success(message: string): void {
    this.snackBar.open(message, 'Close', { duration: 3500 });
  }

  private error(message: string): void {
    this.snackBar.open(message, 'Close', { duration: 5500 });
  }
}
