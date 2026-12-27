import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ActivityLogResponse, ActivityLogFilter, PageResponse } from '../../../core/models/activity-log.models';
import { UserRole } from '../../../core/models/auth.models';
import { apiErrorMessage } from '../../../core/models/common.models';
import { InsightsService } from '../../../core/services/insight.service';

@Component({
  selector: 'app-admin-activity-log',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatSnackBarModule],
  templateUrl: './admin-activity-log.component.html',
  styleUrl: './admin-activity-log.component.css'
})
export class AdminActivityLogComponent implements OnInit {
 private readonly insightsService = inject(InsightsService);
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  readonly logs = signal<ActivityLogResponse[]>([]);
  readonly selectedLog = signal<ActivityLogResponse | null>(null);

  readonly loading = signal(false);
  readonly page = signal(0);
  readonly size = 20;
  readonly total = signal(0);

  readonly roles: UserRole[] = ['ADMIN', 'USER'];

  readonly modules = [
    'APPOINTMENT',
    'AUTH',
    'CONTACT',
    'MEDIA',
    'REVIEW',
    'SERVICE',
    'USER',
    'ADMIN'
  ];

  readonly filterForm = this.fb.group({
    userId: [''],
    role: ['' as string],
    module: [''],
    entityType: [''],
    entityId: [''],
    from: [''],
    to: ['']
  });

  ngOnInit(): void {
    this.loadLogs();
  }

  loadLogs(): void {
    this.loading.set(true);

    const value = this.filterForm.getRawValue();

    const filter: ActivityLogFilter = {
      userId: value.userId?.trim() || undefined,
      role: value.role ? value.role as UserRole : undefined,
      module: value.module || undefined,
      entityType: value.entityType?.trim() || undefined,
      entityId: value.entityId?.trim() || undefined,
      from: value.from || undefined,
      to: value.to || undefined,
      page: this.page(),
      size: this.size
    };

    this.insightsService.activityLogs(filter)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
       next: (response: ActivityLogResponse[] | PageResponse<ActivityLogResponse>) => {
  const items = Array.isArray(response) ? response : (response.items ?? []);
  this.logs.set(items);
  this.total.set(
    Array.isArray(response)
      ? this.page() * this.size + items.length + (items.length === this.size ? 1 : 0)
      : (response.total ?? items.length)
  );
  this.loading.set(false);
},
        error: (error) => {
          this.loading.set(false);
          this.showError(error);
        }
      });
  }

  applyFilters(): void {
    const { from, to } = this.filterForm.getRawValue();

    if (from && to && from > to) {
      this.snackBar.open(
        'The start date cannot be after the end date.',
        'Close',
        { duration: 3500 }
      );
      return;
    }

    this.page.set(0);
    this.loadLogs();
  }

  resetFilters(): void {
    this.filterForm.reset({
      userId: '',
      role: '',
      module: '',
      entityType: '',
      entityId: '',
      from: '',
      to: ''
    });

    this.page.set(0);
    this.loadLogs();
  }

  previousPage(): void {
    if (this.page() > 0) {
      this.page.update(value => value - 1);
      this.loadLogs();
    }
  }

  nextPage(): void {
    if ((this.page() + 1) * this.size < this.total()) {
      this.page.update(value => value + 1);
      this.loadLogs();
    }
  }

  openDetails(log: ActivityLogResponse): void {
    this.selectedLog.set(log);
  }

  closeDetails(): void {
    this.selectedLog.set(null);
  }

  actionClass(action: string): string {
    const value = action.toLowerCase();

    if (value.includes('delete') || value.includes('reject') ||
        value.includes('cancel')) {
      return 'action-danger';
    }

    if (value.includes('create') || value.includes('approve') ||
        value.includes('register')) {
      return 'action-success';
    }

    return 'action-neutral';
  }

  private showError(error: unknown): void {
    this.snackBar.open(apiErrorMessage(error), 'Close', {
      duration: 4000
    });
  }
}
