import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { toParams } from '../models/common.models';
import {
  MediaResponse, MediaSection, MediaUpdateRequest, MediaUploadRequest, ReorderItem,
} from '../models/application-media.models';
import { MessageResponse } from '../models/auth.models';

/** Public media endpoints (PublicController) + admin media endpoints (AdminController). */
@Injectable({ providedIn: 'root' })
export class ApplicationMediaService {
  private readonly http = inject(HttpClient);
  private readonly pub = `${environment.apiUrl}/api/media`;
  private readonly admin = `${environment.apiUrl}/api/admin/media`;

  // ---------- public ----------

  featured(): Observable<MediaResponse[]> {
    return this.http.get<MediaResponse[]>(`${this.pub}/featured`);
  }

  bySection(section: MediaSection): Observable<MediaResponse[]> {
    return this.http.get<MediaResponse[]>(`${this.pub}/${section.toLowerCase()}`);
  }

  // ---------- admin ----------

  adminList(section?: MediaSection, active?: boolean, page = 0, size = 20): Observable<MediaResponse[]> {
    return this.http.get<MediaResponse[]>(this.admin, { params: toParams({ section, active, page, size }) });
  }

  adminGet(id: string): Observable<MediaResponse> {
    return this.http.get<MediaResponse>(`${this.admin}/${id}`);
  }

  /** Multipart: the image plus the details as form fields. JPEG, PNG or WEBP, max 5 MB. */
  upload(file: File, info: MediaUploadRequest): Observable<MediaResponse> {
    const form = new FormData();
    form.append('file', file);
    form.append('title', info.title);
    form.append('section', info.section);
    if (info.description) form.append('description', info.description);
    if (info.altText) form.append('altText', info.altText);
    if (info.displayOrder !== undefined && info.displayOrder !== null) {
      form.append('displayOrder', String(info.displayOrder));
    }
    if (info.isFeatured !== undefined) form.append('isFeatured', String(info.isFeatured));
    return this.http.post<MediaResponse>(`${this.admin}/upload`, form);
  }

  update(id: string, body: MediaUpdateRequest): Observable<MediaResponse> {
    return this.http.put<MediaResponse>(`${this.admin}/${id}`, body);
  }

  replace(id: string, file: File): Observable<MediaResponse> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<MediaResponse>(`${this.admin}/${id}/replace`, form);
  }

  activate(id: string): Observable<MediaResponse> {
    return this.http.patch<MediaResponse>(`${this.admin}/${id}/activate`, {});
  }

  deactivate(id: string): Observable<MediaResponse> {
    return this.http.patch<MediaResponse>(`${this.admin}/${id}/deactivate`, {});
  }

  /** All orders change or none. */
  reorder(items: ReorderItem[]): Observable<MessageResponse> {
    return this.http.put<MessageResponse>(`${this.admin}/reorder`, { items });
  }

  /** Returns 204. */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.admin}/${id}`);
  }
}