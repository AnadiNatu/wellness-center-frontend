import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { SessionResponse, BookingType, AppointmentResponse, ParticipantDto, BookingRequest } from '../../../core/models/appointment.models';
import { IsoDate, apiErrorMessage } from '../../../core/models/common.models';
import { ServiceResponse } from '../../../core/models/wellness.models';
import { AppointmentService } from '../../../core/services/appointment.service';
import { WellnessService } from '../../../core/services/wellness.service';

@Component({
  selector: 'app-booking',
  standalone: true,
  imports: [CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatSnackBarModule,
    MatProgressBarModule],
  templateUrl: './booking.component.html',
  styleUrl: './booking.component.css'
})
export class BookingComponent {

  private readonly wellness = inject(WellnessService);
  private readonly appointments = inject(AppointmentService);
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  readonly loadingServices = signal(false);
  readonly loadingSessions = signal(false);
  readonly booking = signal(false);

  readonly services = signal<ServiceResponse[]>([]);
  readonly selectedService = signal<ServiceResponse | null>(null);
  readonly sessions = signal<SessionResponse[]>([]);
  readonly selectedSession = signal<SessionResponse | null>(null);

  readonly currentStep = signal(1);
  readonly bookingType = signal<BookingType>('INDIVIDUAL');

  readonly result = signal<AppointmentResponse | null>(null);

  readonly today = this.localDate(new Date());
  readonly maxDate = this.localDate(
    new Date(new Date().setDate(new Date().getDate() + 30))
  );

  readonly dateForm = this.fb.nonNullable.group({
    from: [this.today, Validators.required],
    to: [this.localDate(new Date(new Date().setDate(new Date().getDate() + 14))), Validators.required]
  });

  readonly bookingForm = this.fb.nonNullable.group({
    numberOfParticipants: [1, [Validators.required, Validators.min(1)]],
    participantNames: [''],
    participantPhones: [''],
    userNotes: ['', Validators.maxLength(1000)]
  });

  constructor() {
    this.loadServices();
  }

  private localDate(date: Date): IsoDate {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  loadServices(): void {
    this.loadingServices.set(true);

    this.wellness.list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: services => {
          this.services.set(services.filter(service => service.isActive));
          this.loadingServices.set(false);
        },
        error: err => this.handleError(err)
      });
  }

  chooseService(service: ServiceResponse): void {
    this.selectedService.set(service);
    this.selectedSession.set(null);
    this.sessions.set([]);
    this.currentStep.set(2);
    this.result.set(null);

    this.loadSessions();
  }

  loadSessions(): void {
    const service = this.selectedService();
    const { from, to } = this.dateForm.getRawValue();

    if (!service || this.loadingSessions()) return;

    if (!from || !to || from > to) {
      this.error('Please select a valid date range.');
      return;
    }

    const start = new Date(`${from}T00:00:00`);
    const end = new Date(`${to}T00:00:00`);
    const days = Math.round((end.getTime() - start.getTime()) / 86400000);

    if (days > 30) {
      this.error('Please select a date range of maximum 31 days.');
      return;
    }

    this.loadingSessions.set(true);
    this.selectedSession.set(null);

    this.appointments.sessions(service.id, from, to)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: sessions => {
          this.sessions.set(sessions);
          this.loadingSessions.set(false);
        },
        error: err => this.handleError(err)
      });
  }

  chooseSession(session: SessionResponse): void {
    if (!session.bookable || session.remainingSeats < 1) return;

    this.selectedSession.set(session);
    this.bookingType.set('INDIVIDUAL');

    this.bookingForm.reset({
      numberOfParticipants: 1,
      participantNames: '',
      participantPhones: '',
      userNotes: ''
    });

    this.currentStep.set(3);
  }

  setBookingType(type: BookingType): void {
    this.bookingType.set(type);

    const session = this.selectedSession();
    const maxSeats = session?.remainingSeats ?? 1;

    if (type === 'GROUP') {
      this.bookingForm.controls.numberOfParticipants.setValue(
        Math.min(2, maxSeats)
      );
    } else {
      this.bookingForm.controls.numberOfParticipants.setValue(1);
    }

    this.bookingForm.controls.numberOfParticipants.updateValueAndValidity();
  }

  get maxParticipants(): number {
    return this.selectedSession()?.remainingSeats ?? 1;
  }

  get participantCount(): number {
    return this.bookingType() === 'GROUP'
      ? this.bookingForm.controls.numberOfParticipants.value
      : 1;
  }

  get participantNames(): string[] {
    return this.bookingForm.controls.participantNames.value
      .split('\n')
      .map(name => name.trim())
      .filter(Boolean);
  }

  get participantPhones(): string[] {
    return this.bookingForm.controls.participantPhones.value
      .split('\n')
      .map(phone => phone.trim())
      .filter(Boolean);
  }

  submitBooking(): void {
    const service = this.selectedService();
    const session = this.selectedSession();

    if (!service || !session || this.booking()) return;

    if (this.bookingForm.invalid) {
      this.bookingForm.markAllAsTouched();
      return;
    }

    const values = this.bookingForm.getRawValue();

    const count = this.bookingType() === 'GROUP'
      ? values.numberOfParticipants
      : 1;

    if (this.bookingType() === 'GROUP' && count < 2) {
      this.error('A group booking requires at least 2 participants.');
      return;
    }

    if (count > session.remainingSeats) {
      this.error(`Only ${session.remainingSeats} seats remain.`);
      return;
    }

    const names = this.participantNames;
    const phones = this.participantPhones;

    if (names.length > count || phones.length > count) {
      this.error('Participant details cannot exceed the booked seats.');
      return;
    }

    const participantDetails: ParticipantDto[] = names.map((name, index) => ({
      name,
      phone: phones[index] || undefined
    }));

    const body: BookingRequest = {
      serviceId: service.id,
      appointmentDate: session.date,
      startTime: session.startTime.slice(0, 5),
      bookingType: this.bookingType(),
      ...(this.bookingType() === 'GROUP'
        ? { numberOfParticipants: count }
        : {}),
      ...(participantDetails.length ? { participantDetails } : {}),
      userNotes: values.userNotes.trim() || undefined
    };

    this.booking.set(true);

    this.appointments.book(body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => {
          this.result.set(response);
          this.booking.set(false);
          this.success('Your booking has been submitted successfully.');
        },
        error: err => this.handleError(err)
      });
  }

  backToServices(): void {
    this.selectedService.set(null);
    this.selectedSession.set(null);
    this.sessions.set([]);
    this.currentStep.set(1);
  }

  backToSessions(): void {
    this.selectedSession.set(null);
    this.currentStep.set(2);
  }

  bookAnother(): void {
    this.result.set(null);
    this.selectedSession.set(null);
    this.currentStep.set(2);
    this.loadSessions();
  }

  private handleError(err: unknown): void {
    this.loadingServices.set(false);
    this.loadingSessions.set(false);
    this.booking.set(false);

    this.error(apiErrorMessage(err));
  }

  private success(message: string): void {
    this.snackBar.open(message, 'Close', { duration: 3500 });
  }

  private error(message: string): void {
    this.snackBar.open(message, 'Close', { duration: 5500 });
  }

}