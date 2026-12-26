import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { apiErrorMessage } from '../../../core/models/common.models';
import { ReviewResponse, ReviewFilter } from '../../../core/models/review.models';
import { ReviewService } from '../../../core/services/review.service';

@Component({
  selector: 'app-admin-reviews',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatSnackBarModule],
  templateUrl: './admin-reviews.component.html',
  styleUrl: './admin-reviews.component.css'
})
export class AdminReviewsComponent implements OnInit {
private readonly reviewService = inject(ReviewService);
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  readonly reviews = signal<ReviewResponse[]>([]);
  readonly loading = signal(false);
  readonly actionId = signal<string | null>(null);

  readonly page = signal(0);
  readonly size = 10;
  readonly total = signal(0);

  readonly filterForm = this.fb.group({
    serviceId: [''],
    status: ['ALL']
  });

  readonly replyForm = this.fb.group({
    reply: ['']
  });

  readonly selectedReview = signal<ReviewResponse | null>(null);

  ngOnInit(): void {
    this.loadReviews();
  }

  loadReviews(): void {
    this.loading.set(true);

    const status = this.filterForm.value.status ?? 'ALL';

    const filter: ReviewFilter = {
      serviceId: this.filterForm.value.serviceId?.trim() || undefined,
      page: this.page(),
      size: this.size
    };

    if (status === 'PENDING') {
      filter.approved = false;
      filter.visible = true;
    } else if (status === 'APPROVED') {
      filter.approved = true;
      filter.visible = true;
    } else if (status === 'REJECTED') {
      filter.approved = false;
      filter.visible = false;
    } else if (status === 'HIDDEN') {
      filter.approved = true;
      filter.visible = false;
    }

    this.reviewService.adminList(filter)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response: any) => {
          // Supports either a paginated response or a plain array.
          if (Array.isArray(response)) {
            this.reviews.set(response);
            this.total.set(response.length);
          } else {
            this.reviews.set(response.items ?? []);
           this.total.set(this.page() * this.size + response.length + (response.length === this.size ? 1 : 0));
          }

          this.loading.set(false);
        },
        error: (error) => {
          this.loading.set(false);
          this.showError(error);
        }
      });
  }

  applyFilters(): void {
    this.page.set(0);
    this.loadReviews();
  }

  resetFilters(): void {
    this.filterForm.reset({
      serviceId: '',
      status: 'ALL'
    });
    this.page.set(0);
    this.loadReviews();
  }

  previousPage(): void {
    if (this.page() > 0) {
      this.page.update(value => value - 1);
      this.loadReviews();
    }
  }

  nextPage(): void {
    if ((this.page() + 1) * this.size < this.total()) {
      this.page.update(value => value + 1);
      this.loadReviews();
    }
  }

  openReview(review: ReviewResponse): void {
    this.selectedReview.set(review);
    this.replyForm.patchValue({
      reply: review.adminReply ?? ''
    });
  }

  closeReview(): void {
    this.selectedReview.set(null);
  }

  approve(review: ReviewResponse): void {
    this.runAction(review.id, () => this.reviewService.approve(review.id));
  }

  reject(review: ReviewResponse): void {
    this.runAction(review.id, () => this.reviewService.reject(review.id));
  }

  hide(review: ReviewResponse): void {
    this.runAction(review.id, () => this.reviewService.hide(review.id));
  }

 saveReply(review: ReviewResponse): void {
  const reply = this.replyForm.getRawValue().reply?.trim() ?? '';

  if (!reply) {
    this.replyForm.markAllAsTouched();
    return;
  }

  this.runAction(review.id, () =>
    this.reviewService.reply(review.id, reply)
  );
}

  private runAction(id: string, request: any): void {
    this.actionId.set(id);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.actionId.set(null);
        this.snackBar.open('Review updated successfully.', 'Close', {
          duration: 3000
        });
        this.closeReview();
        this.loadReviews();
      },
      error: (error: unknown) => {
        this.actionId.set(null);
        this.showError(error);
      }
    });
  }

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

  stars(rating: number): string {
    return '★'.repeat(rating) + '☆'.repeat(5 - rating);
  }

  private showError(error: unknown): void {
    this.snackBar.open(apiErrorMessage(error), 'Close', {
      duration: 4000
    });
  }
}
