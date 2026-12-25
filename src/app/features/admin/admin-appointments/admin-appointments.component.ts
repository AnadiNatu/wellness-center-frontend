import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Observable } from 'rxjs';
import {
  AppointmentFilter,
  AppointmentResponse,
  AppointmentStatus,
  RescheduleRequest,
  MeetingLinkRequest
} from '../../../core/models/appointment.models';
import { AppointmentService } from '../../../core/services/appointment.service';

@Component({
  selector: 'app-admin-appointments',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatSnackBarModule],
  templateUrl: './admin-appointments.component.html',
  styleUrl: './admin-appointments.component.css'
})
export class AdminAppointmentsComponent implements OnInit {

   private readonly appointmentService = inject(AppointmentService);
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  readonly appointments = signal<AppointmentResponse[]>([]);
  readonly selectedAppointment = signal<AppointmentResponse | null>(null);

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly actionId = signal<string | null>(null);

  readonly statuses: AppointmentStatus[] = [
    'PENDING',
    'APPROVED',
    'REJECTED',
    'CANCELLED',
    'COMPLETED'
  ];

  readonly filterForm = this.fb.group({
    status: ['' as string],
    date: [''],
    ref: ['']
  });

  readonly rejectionForm = this.fb.group({
    reason: ['', Validators.required]
  });

  readonly cancellationForm = this.fb.group({
    reason: ['', Validators.required]
  });

  readonly rescheduleForm = this.fb.group({
    appointmentDate: ['', Validators.required],
    startTime: ['', Validators.required]
  });

  readonly meetingForm = this.fb.group({
    meetingLink: [''],
    meetingPlatform: [''],
    location: ['']
  });

  readonly notesForm = this.fb.group({
    notes: ['']
  });

  ngOnInit(): void {
    this.loadAppointments();
  }

  loadAppointments(): void {
    this.loading.set(true);

    const filter: AppointmentFilter = {
      status: this.filterForm.value.status
        ? this.filterForm.value.status as AppointmentStatus
        : undefined,
      date: this.filterForm.value.date || undefined,
      ref: this.filterForm.value.ref || undefined
    };

    this.appointmentService.adminList(filter)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.appointments.set(response);
          this.loading.set(false);
        },
        error: (error) => {
          this.loading.set(false);
          this.showError(error);
        }
      });
  }

  resetFilters(): void {
    this.filterForm.reset({
      status: '',
      date: '',
      ref: ''
    });

    this.loadAppointments();
  }

  openAppointment(appointment: AppointmentResponse): void {
    this.appointmentService.adminGet(appointment.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.selectedAppointment.set(response);

          this.notesForm.patchValue({
            notes: response.adminNotes ?? ''
          });

          this.meetingForm.patchValue({
            meetingLink: response.meetingLink ?? '',
            meetingPlatform: response.meetingPlatform ?? '',
            location: response.location ?? ''
          });

          this.rescheduleForm.patchValue({
            appointmentDate: response.appointmentDate,
            startTime: response.startTime
          });
        },
        error: (error) => this.showError(error)
      });
  }

  closeDetails(): void {
    this.selectedAppointment.set(null);
  }

  approve(appointment: AppointmentResponse): void {
    this.runAction(appointment.id, () =>
      this.appointmentService.approve(appointment.id)
    );
  }

  reject(appointment: AppointmentResponse): void {
    if (this.rejectionForm.invalid) {
      this.rejectionForm.markAllAsTouched();
      return;
    }

    const reason = this.rejectionForm.value.reason ?? '';

    this.runAction(appointment.id, () =>
      this.appointmentService.reject(appointment.id, reason)
    );
  }

  cancel(appointment: AppointmentResponse): void {
    if (this.cancellationForm.invalid) {
      this.cancellationForm.markAllAsTouched();
      return;
    }

    const reason = this.cancellationForm.value.reason ?? '';

    this.runAction(appointment.id, () =>
      this.appointmentService.adminCancel(appointment.id, reason)
    );
  }

  complete(appointment: AppointmentResponse): void {
    this.runAction(appointment.id, () =>
      this.appointmentService.complete(appointment.id)
    );
  }

  reschedule(appointment: AppointmentResponse): void {
    if (this.rescheduleForm.invalid) {
      this.rescheduleForm.markAllAsTouched();
      return;
    }

    const request = this.rescheduleForm.getRawValue() as RescheduleRequest;

    this.runAction(appointment.id, () =>
      this.appointmentService.reschedule(appointment.id, request)
    );
  }

  saveMeetingDetails(appointment: AppointmentResponse): void {
    const request = this.meetingForm.getRawValue() as MeetingLinkRequest;

    this.runAction(appointment.id, () =>
      this.appointmentService.meetingLink(appointment.id, request)
    );
  }

  saveNotes(appointment: AppointmentResponse): void {
    const notes = this.notesForm.value.notes ?? '';

    this.runAction(appointment.id, () =>
      this.appointmentService.notes(appointment.id, notes)
    );
  }

 private runAction(id: string, request: () => Observable<unknown>): void {
  this.actionId.set(id);

  request().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
    next: () => {
      this.actionId.set(null);
      this.snackBar.open('Review updated successfully.', 'Close', { duration: 3000 });
      this.closeReview();
      this.loadReviews();
    },
    error: (error: unknown) => {
      this.actionId.set(null);
      this.showError(error);
    }
  });
}
  closeReview() {
    throw new Error('Method not implemented.');
  }
  loadReviews() {
    throw new Error('Method not implemented.');
  }

  statusClass(status: AppointmentStatus): string {
    return `status-${status.toLowerCase()}`;
  }

  private showError(error: any): void {
    const message =
      error?.error?.message ??
      error?.message ??
      'Something went wrong. Please try again.';

    this.snackBar.open(message, 'Close', { duration: 4000 });
  }

}
