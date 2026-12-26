import { CommonModule } from '@angular/common';
import {
  Component,
  DestroyRef,
  OnDestroy,
  OnInit,
  inject,
  signal
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MediaResponse, MEDIA_SECTIONS, MediaSection, MediaUpdateRequest, MediaUploadRequest, ReorderItem } from '../../../core/models/application-media.models';
import { apiErrorMessage } from '../../../core/models/common.models';
import { ApplicationMediaService } from '../../../core/services/application-media.service';
@Component({
  selector: 'app-admin-media',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatSnackBarModule],
  templateUrl: './admin-media.component.html',
  styleUrl: './admin-media.component.css'
})
export class AdminMediaComponent implements OnInit, OnDestroy {

  private readonly mediaService = inject(ApplicationMediaService);
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  readonly media = signal<MediaResponse[]>([]);
  readonly selectedMedia = signal<MediaResponse | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly uploading = signal(false);
  readonly actionId = signal<string | null>(null);
  readonly editorOpen = signal(false);
  readonly sections = MEDIA_SECTIONS;

  readonly filterForm = this.fb.group({
    section: ['' as string],
    active: ['ALL']
  });

  readonly mediaForm = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(150)]],
    section: ['HOME' as MediaSection, Validators.required],
    description: [''],
    altText: [''],
    displayOrder: [0, [Validators.required, Validators.min(0)]],
    isFeatured: [false],
    isActive: [true]
  });

  selectedFile: File | null = null;
  previewUrl: string | null = null;

  ngOnInit(): void {
    this.loadMedia();
  }

  ngOnDestroy(): void {
    this.clearPreview();
  }

  loadMedia(): void {
    this.loading.set(true);

    const section = this.filterForm.value.section as MediaSection | '';
    const activeValue = this.filterForm.value.active;

    const active = activeValue === 'ALL'
      ? undefined
      : activeValue === 'ACTIVE';

    this.mediaService.adminList(
      section || undefined,
      active,
      0,
      100
    ).pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response: any) => {
          this.media.set(
            Array.isArray(response) ? response : response.items ?? []
          );
          this.loading.set(false);
        },
        error: (error) => {
          this.loading.set(false);
          this.showError(error);
        }
      });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

    if (!allowedTypes.includes(file.type)) {
      this.showMessage('Only JPEG, PNG and WEBP images are allowed.');
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.showMessage('The image must not exceed 5 MB.');
      input.value = '';
      return;
    }

    this.clearPreview();
    this.selectedFile = file;
    this.previewUrl = URL.createObjectURL(file);
  }

  // openCreate(): void {
  //   this.selectedMedia.set(null);
  //   this.selectedFile = null;
  //   this.clearPreview();

  //   this.mediaForm.reset({
  //     title: '',
  //     section: 'HOME',
  //     description: '',
  //     altText: '',
  //     displayOrder: this.media().length,
  //     isFeatured: false,
  //     isActive: true
  //   });
  // }

  // openEdit(item: MediaResponse): void {
  //   this.selectedMedia.set(item);
  //   this.selectedFile = null;
  //   this.clearPreview();

  //   this.mediaForm.patchValue({
  //     title: item.title,
  //     section: item.section,
  //     description: item.description ?? '',
  //     altText: item.altText ?? '',
  //     displayOrder: item.displayOrder,
  //     isFeatured: item.isFeatured,
  //     isActive: item.isActive
  //   });
  // }

  // closeEditor(): void {
  //   this.selectedMedia.set(null);
  //   this.selectedFile = null;
  //   this.clearPreview();
  // }

  saveMedia(): void {
    if (this.mediaForm.invalid) {
      this.mediaForm.markAllAsTouched();
      return;
    }

    const item = this.selectedMedia();
    const value = this.mediaForm.getRawValue();

    if (!item && !this.selectedFile) {
      this.showMessage('Please select an image to upload.');
      return;
    }

    this.saving.set(true);

    if (item) {
      const request: MediaUpdateRequest = {
        title: value.title!,
        section: value.section!,
        description: value.description || undefined,
        altText: value.altText || undefined,
        displayOrder: value.displayOrder!,
        isActive: value.isActive!,
        isFeatured: value.isFeatured!
      };

      this.mediaService.update(item.id, request)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            if (this.selectedFile) {
              this.replaceImage(item.id);
            } else {
              this.finishSave('Media details updated.');
            }
          },
          error: (error) => {
            this.saving.set(false);
            this.showError(error);
          }
        });

      return;
    }

    this.uploadNewMedia();
  }

  private uploadNewMedia(): void {
    if (!this.selectedFile) return;

    const value = this.mediaForm.getRawValue();

    const info: MediaUploadRequest = {
      title: value.title!,
      section: value.section!,
      description: value.description || undefined,
      altText: value.altText || undefined,
      displayOrder: value.displayOrder!,
      isFeatured: value.isFeatured!
    };

    this.uploading.set(true);

    this.mediaService.upload(this.selectedFile, info)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.uploading.set(false);
          this.finishSave('Image uploaded successfully.');
        },
        error: (error) => {
          this.uploading.set(false);
          this.saving.set(false);
          this.showError(error);
        }
      });
  }

  private replaceImage(id: string): void {
    if (!this.selectedFile) {
      this.finishSave('Media details updated.');
      return;
    }

    this.uploading.set(true);

    this.mediaService.replace(id, this.selectedFile)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.uploading.set(false);
          this.finishSave('Image replaced successfully.');
        },
        error: (error) => {
          this.uploading.set(false);
          this.saving.set(false);
          this.showError(error);
        }
      });
  }

  toggleActive(item: MediaResponse): void {
    const request = item.isActive
      ? this.mediaService.deactivate(item.id)
      : this.mediaService.activate(item.id);

    this.runAction(item.id, request);
  }

  deleteMedia(item: MediaResponse): void {
    if (!confirm(`Delete "${item.title}" permanently?`)) return;

    this.runAction(item.id, this.mediaService.delete(item.id));
  }

  move(item: MediaResponse, direction: -1 | 1): void {
    const items = [...this.media()];
    const currentIndex = items.findIndex(media => media.id === item.id);
    const nextIndex = currentIndex + direction;

    if (nextIndex < 0 || nextIndex >= items.length) return;

    [items[currentIndex], items[nextIndex]] =
      [items[nextIndex], items[currentIndex]];

    const reorderItems: ReorderItem[] = items.map((media, index) => ({
      id: media.id,
      displayOrder: index
    }));

    this.actionId.set(item.id);

    this.mediaService.reorder(reorderItems)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.actionId.set(null);
          this.showMessage('Media order updated.');
          this.loadMedia();
        },
        error: (error) => {
          this.actionId.set(null);
          this.showError(error);
        }
      });
  }

  private runAction(id: string, request: any): void {
    this.actionId.set(id);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.actionId.set(null);
        this.showMessage('Media updated successfully.');
        this.loadMedia();
      },
      error: (error: unknown) => {
        this.actionId.set(null);
        this.showError(error);
      }
    });
  }

  private finishSave(message: string): void {
    this.saving.set(false);
    this.selectedFile = null;
    this.clearPreview();
    this.closeEditor();
    this.showMessage(message);
    this.loadMedia();
  }

  private clearPreview(): void {
    if (this.previewUrl) {
      URL.revokeObjectURL(this.previewUrl);
      this.previewUrl = null;
    }
  }

  private showMessage(message: string): void {
    this.snackBar.open(message, 'Close', { duration: 3000 });
  }

  private showError(error: unknown): void {
    this.snackBar.open(apiErrorMessage(error), 'Close', {
      duration: 4000
    });
  }

  openCreate(): void {
  this.editorOpen.set(true);
  this.selectedMedia.set(null);
  this.selectedFile = null;
  this.clearPreview();

  this.mediaForm.reset({
    title: '',
    section: 'HOME',
    description: '',
    altText: '',
    displayOrder: this.media().length,
    isFeatured: false,
    isActive: true
  });
}

openEdit(item: MediaResponse): void {
  this.editorOpen.set(true);
  this.selectedMedia.set(item);
  this.selectedFile = null;
  this.clearPreview();

  this.mediaForm.patchValue({
    title: item.title,
    section: item.section,
    description: item.description ?? '',
    altText: item.altText ?? '',
    displayOrder: item.displayOrder,
    isFeatured: item.isFeatured,
    isActive: item.isActive
  });
}

closeEditor(): void {
  this.editorOpen.set(false);
  this.selectedMedia.set(null);
  this.selectedFile = null;
  this.clearPreview();
}

}
