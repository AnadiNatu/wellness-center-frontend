import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import {
  FormArray, FormBuilder, ReactiveFormsModule, Validators
} from '@angular/forms';
import {
  FormControl,
  FormGroup,
} from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { apiErrorMessage } from '../../../core/models/common.models';
import { ServiceResponse, SERVICE_TYPES, DIFFICULTY_LEVELS, DAYS_OF_WEEK, ServiceType, DifficultyLevel, SlotDto, DayOfWeek, ServiceRequest } from '../../../core/models/wellness.models';
import { WellnessService } from '../../../core/services/wellness.service';

type SlotForm = FormGroup<{
  dayOfWeek: FormControl<DayOfWeek>;
  startTime: FormControl<string>;
  location: FormControl<string>;
  meetingPlatform: FormControl<string>;
  meetingLink: FormControl<string>;
}>;

@Component({
  selector: 'app-admin-services',
  standalone: true,
  imports: [CommonModule,
    ReactiveFormsModule,
    MatSnackBarModule,
    MatProgressBarModule],
  templateUrl: './admin-services.component.html',
  styleUrl: './admin-services.component.css'
})
export class AdminServicesComponent {
 private readonly wellness = inject(WellnessService);
  private readonly fb = inject(FormBuilder);
  private readonly snack = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly uploading = signal(false);
  readonly actionId = signal<string | null>(null);

  readonly services = signal<ServiceResponse[]>([]);
  readonly selectedService = signal<ServiceResponse | null>(null);

  readonly editing = signal(false);
  readonly selectedFile = signal<File | null>(null);
  readonly previewUrl = signal<string | null>(null);

  readonly serviceTypes = SERVICE_TYPES;
  readonly difficultyLevels = DIFFICULTY_LEVELS;
  readonly days = DAYS_OF_WEEK;

  readonly page = signal(0);
  readonly pageSize = 20;

  readonly form = this.fb.nonNullable.group({
    serviceName: ['', [Validators.required, Validators.maxLength(150)]],
    shortDescription: ['', Validators.maxLength(300)],
    description: ['', Validators.maxLength(5000)],
    benefits: ['', Validators.maxLength(2000)],
    durationMinutes: [60, [Validators.required, Validators.min(1)]],
    price: [0, [Validators.required, Validators.min(0)]],
    currency: ['INR'],
    serviceType: ['YOGA' as ServiceType, Validators.required],
    difficultyLevel: ['ALL_LEVELS' as DifficultyLevel, Validators.required],
    maxParticipants: [1, [Validators.required, Validators.min(1)]],
    isActive: [true],
    isFeatured: [false],
    displayOrder: [0],
    availabilitySlots: this.fb.array<SlotForm>([])
  });

get slots(): FormArray<SlotForm> {
  return this.form.controls.availabilitySlots;
}

  constructor() {
    this.load();
  }

  load(): void {
    if (this.loading()) return;
    this.loading.set(true);

    this.wellness.adminList(this.page(), this.pageSize)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => {
          this.services.set(data);
          this.loading.set(false);
        },
        error: err => this.handleError(err)
      });
  }

  private createSlot(slot?: SlotDto): SlotForm {
  return this.fb.nonNullable.group({
    dayOfWeek: [
      slot?.dayOfWeek ?? 'MONDAY' as DayOfWeek,
      Validators.required
    ],
    startTime: [
      slot?.startTime ?? '09:00',
      Validators.required
    ],
    location: [slot?.location ?? ''],
    meetingPlatform: [slot?.meetingPlatform ?? ''],
    meetingLink: [slot?.meetingLink ?? '']
  });
}

  addSlot(): void {
    this.slots.push(this.createSlot());
  }

  removeSlot(index: number): void {
    this.slots.removeAt(index);
  }

  openCreate(): void {
    this.selectedService.set(null);
    this.editing.set(true);
    this.resetForm();
    this.addSlot();
  }

  openEdit(service: ServiceResponse): void {
    this.selectedService.set(service);
    this.loading.set(true);

    this.wellness.adminGet(service.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: detail => {
          this.selectedService.set(detail);
          this.resetForm();
          this.form.patchValue({
            serviceName: detail.serviceName,
            shortDescription: detail.shortDescription ?? '',
            description: detail.description ?? '',
            benefits: detail.benefits ?? '',
            durationMinutes: detail.durationMinutes,
            price: detail.price,
            currency: detail.currency,
            serviceType: detail.serviceType,
            difficultyLevel: detail.difficultyLevel,
            maxParticipants: detail.maxParticipants,
            isActive: detail.isActive,
            isFeatured: detail.isFeatured,
            displayOrder: detail.displayOrder
          });

          detail.availabilitySlots.forEach(slot => {
            this.slots.push(this.createSlot(slot));
          });

          this.editing.set(true);
          this.loading.set(false);
        },
        error: err => this.handleError(err)
      });
  }

  private resetForm(): void {
    this.form.reset({
      serviceName: '',
      shortDescription: '',
      description: '',
      benefits: '',
      durationMinutes: 60,
      price: 0,
      currency: 'INR',
      serviceType: 'YOGA',
      difficultyLevel: 'ALL_LEVELS',
      maxParticipants: 1,
      isActive: true,
      isFeatured: false,
      displayOrder: 0
    });

    while (this.slots.length) this.slots.removeAt(0);
    this.selectedFile.set(null);
    this.previewUrl.set(null);
  }

  save(): void {
    if (this.saving()) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error('Please correct the highlighted form fields.');
      return;
    }

    const values = this.form.getRawValue();

    const body: ServiceRequest = {
      ...values,
      shortDescription: values.shortDescription.trim() || undefined,
      description: values.description.trim() || undefined,
      benefits: values.benefits.trim() || undefined,
      currency: values.currency.trim() || undefined,
      availabilitySlots: values.availabilitySlots.map(slot => ({
  ...slot,
  location: slot.location.trim() || undefined,
  meetingPlatform: slot.meetingPlatform.trim() || undefined,
  meetingLink: slot.meetingLink.trim() || undefined
}))
    };

    const existing = this.selectedService();
    this.saving.set(true);

    const request = existing
      ? this.wellness.update(existing.id, body)
      : this.wellness.create(body);

    request.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: service => {
          this.saving.set(false);
          this.success(existing ? 'Service updated.' : 'Service created.');

          this.editing.set(false);
          this.selectedService.set(service);
          this.load();

          const file = this.selectedFile();
          if (file) this.uploadImage(service.id, file);
        },
        error: err => this.handleError(err)
      });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];

    if (!validTypes.includes(file.type) || file.size > 5 * 1024 * 1024) {
      this.error('Choose a JPEG, PNG or WEBP image under 5 MB.');
      input.value = '';
      return;
    }

    this.selectedFile.set(file);

    if (this.previewUrl()) URL.revokeObjectURL(this.previewUrl()!);
    this.previewUrl.set(URL.createObjectURL(file));
  }

  uploadImage(id: string, file: File): void {
    this.uploading.set(true);

    this.wellness.uploadImage(id, file)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.uploading.set(false);
          this.success('Service image uploaded.');
          this.selectedFile.set(null);
          this.load();
        },
        error: err => this.handleError(err)
      });
  }

  activate(service: ServiceResponse): void {
    this.runAction(service.id,
      this.wellness.activate(service.id),
      'Service activated.');
  }

  deactivate(service: ServiceResponse): void {
    if (!confirm(`Deactivate ${service.serviceName}?`)) return;

    this.runAction(service.id,
      this.wellness.deactivate(service.id),
      'Service deactivated.');
  }

  delete(service: ServiceResponse): void {
    if (!confirm(
      `Delete ${service.serviceName}? This cannot be undone.`
    )) return;

    this.actionId.set(service.id);

    this.wellness.delete(service.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.actionId.set(null);
          this.success('Service deleted.');
          this.load();
        },
        error: err => this.handleError(err)
      });
  }

  private runAction(id: string, request: ReturnType<WellnessService['activate']>, message: string): void {
    this.actionId.set(id);

    request.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.actionId.set(null);
          this.success(message);
          this.load();
        },
        error: err => this.handleError(err)
      });
  }

  closeForm(): void {
    this.editing.set(false);
    this.selectedService.set(null);
    this.resetForm();
  }

  previousPage(): void {
    if (this.page() === 0) return;
    this.page.update(p => p - 1);
    this.load();
  }

  nextPage(): void {
    if (this.services().length < this.pageSize) return;
    this.page.update(p => p + 1);
    this.load();
  }

  private handleError(err: unknown): void {
    this.loading.set(false);
    this.saving.set(false);
    this.uploading.set(false);
    this.actionId.set(null);
    this.error(apiErrorMessage(err));
  }

  private success(message: string): void {
    this.snack.open(message, 'Close', { duration: 3500 });
  }

  private error(message: string): void {
    this.snack.open(message, 'Close', { duration: 5500 });
  }
}
