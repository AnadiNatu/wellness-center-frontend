import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import {OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DestroyRef } from '@angular/core';
import { ContactRequest } from '../../../core/models/activity-log.models';
import { MediaResponse } from '../../../core/models/application-media.models';
import { StatusResponse, apiErrorMessage } from '../../../core/models/common.models';
import { ReviewResponse } from '../../../core/models/review.models';
import { ServiceResponse } from '../../../core/models/wellness.models';
import { ApplicationMediaService } from '../../../core/services/application-media.service';
import { PublicService } from '../../../core/services/public.service';
import { ReviewService } from '../../../core/services/review.service';
import { WellnessService } from '../../../core/services/wellness.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatSnackBarModule,
    MatProgressBarModule],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit {
  private readonly mediaService = inject(ApplicationMediaService);
  private readonly wellnessService = inject(WellnessService);
  private readonly reviewService = inject(ReviewService);
  private readonly publicService = inject(PublicService);
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(false);
  readonly contactLoading = signal(false);
  readonly reviewLoading = signal(false);
  readonly statusLoading = signal(false);

  readonly homeMedia = signal<MediaResponse[]>([]);
  readonly aboutMedia = signal<MediaResponse[]>([]);
  readonly galleryMedia = signal<MediaResponse[]>([]);
  readonly featuredMedia = signal<MediaResponse[]>([]);

  readonly services = signal<ServiceResponse[]>([]);
  readonly featuredServices = signal<ServiceResponse[]>([]);
  readonly selectedService = signal<ServiceResponse | null>(null);

  readonly featuredReviews = signal<ReviewResponse[]>([]);
  readonly reviews = signal<ReviewResponse[]>([]);
  readonly selectedServiceFilter = signal('');

  readonly reviewPage = signal(0);
  readonly reviewPageSize = 6;
  readonly canLoadMoreReviews = signal(false);
  readonly showAllReviews = signal(false);

  readonly healthStatus = signal<StatusResponse>({ status: 'DOWN' });
  readonly databaseStatus = signal<StatusResponse>({ status: 'DOWN' });
  readonly redisStatus = signal<StatusResponse>({ status: 'DOWN' });
  readonly testMessage = signal('');

  readonly contactForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    phoneNumber: ['', [Validators.maxLength(30)]],
    subject: ['', [Validators.required, Validators.maxLength(150)]],
    category: ['GENERAL', [Validators.maxLength(50)]],
    message: ['', [Validators.required, Validators.maxLength(3000)]]
  });

  ngOnInit(): void {
    this.loadMedia();
    this.loadServices();
    this.loadReviews();
    this.loadSystemStatus();
  }

  private loadMedia(): void {
    this.loading.set(true);

    this.mediaService.bySection('HOME')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => this.homeMedia.set(data),
        error: err => this.showError(err)
      });

    this.mediaService.bySection('ABOUT')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => this.aboutMedia.set(data),
        error: err => this.showError(err)
      });

    this.mediaService.bySection('GALLERY')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => this.galleryMedia.set(data),
        error: err => this.showError(err)
      });

    this.mediaService.featured()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => {
          this.featuredMedia.set(data);
          this.loading.set(false);
        },
        error: err => {
          this.loading.set(false);
          this.showError(err);
        }
      });
  }

  private loadServices(): void {
    this.wellnessService.list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => this.services.set(data.filter(item => item.isActive)),
        error: err => this.showError(err)
      });

    this.wellnessService.featured()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => this.featuredServices.set(data),
        error: err => this.showError(err)
      });
  }

  selectService(id: string): void {
    if (this.selectedService()?.id === id) {
      this.selectedService.set(null);
      return;
    }

    this.wellnessService.get(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: service => this.selectedService.set(service),
        error: err => this.showError(err)
      });
  }

  private loadReviews(): void {
    this.reviewService.featured()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => this.featuredReviews.set(data),
        error: err => this.showError(err)
      });
  }

  toggleAllReviews(): void {
    this.showAllReviews.update(value => !value);

    if (this.showAllReviews()) {
      this.reviewPage.set(0);
      this.loadAllReviews();
    }
  }

  filterReviews(serviceId: string): void {
    this.selectedServiceFilter.set(serviceId);
    this.reviewPage.set(0);
    this.loadAllReviews();
  }

  loadAllReviews(): void {
    this.reviewLoading.set(true);

    this.reviewService.list(
      this.selectedServiceFilter() || undefined,
      this.reviewPage(),
      this.reviewPageSize
    )
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe({
      next: data => {
        this.reviews.set(data);
        this.canLoadMoreReviews.set(data.length === this.reviewPageSize);
        this.reviewLoading.set(false);
      },
      error: err => {
        this.reviewLoading.set(false);
        this.showError(err);
      }
    });
  }

  previousReviews(): void {
    if (this.reviewPage() === 0) return;
    this.reviewPage.update(page => page - 1);
    this.loadAllReviews();
  }

  nextReviews(): void {
    if (!this.canLoadMoreReviews()) return;
    this.reviewPage.update(page => page + 1);
    this.loadAllReviews();
  }

  submitContact(): void {
    if (this.contactForm.invalid || this.contactLoading()) {
      this.contactForm.markAllAsTouched();
      return;
    }

    this.contactLoading.set(true);

    const body: ContactRequest = this.contactForm.getRawValue();

    this.publicService.contact(body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => {
          this.contactLoading.set(false);
          this.contactForm.reset({
            name: '',
            email: '',
            phoneNumber: '',
            subject: '',
            category: 'GENERAL',
            message: ''
          });
          this.snackBar.open(response.message || 'Message sent successfully.', 'Close', {
            duration: 4000
          });
        },
        error: err => {
          this.contactLoading.set(false);
          this.showError(err);
        }
      });
  }

  private loadSystemStatus(): void {
    this.statusLoading.set(true);

    this.publicService.health()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => this.healthStatus.set(data),
        error: err => this.showError(err)
      });

    this.publicService.test()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => this.testMessage.set(data.message),
        error: err => this.testMessage.set('Application test unavailable')
      });

    this.publicService.database()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => this.databaseStatus.set(data),
        error: err => this.showError(err)
      });

    this.publicService.redis()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => {
          this.redisStatus.set(data);
          this.statusLoading.set(false);
        },
        error: err => {
          this.redisStatus.set({ status: 'DOWN' });
          this.statusLoading.set(false);
          this.showError(err);
        }
      });
  }

  private showError(err: unknown): void {
    this.snackBar.open(apiErrorMessage(err), 'Close', {
      duration: 5000,
      panelClass: ['error-snackbar']
    });
  }

  formatTime(time: string): string {
    return time.slice(0, 5);
  }

  trackById(_index: number, item: { id: string }): string {
    return item.id;
  }
}
