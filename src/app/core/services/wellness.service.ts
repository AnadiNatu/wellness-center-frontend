import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { toParams } from '../models/common.models';
import { ServiceRequest, ServiceResponse } from '../models/wellness.models';

/** Public service endpoints (PublicController) + admin service endpoints (AdminController). */
@Injectable({ providedIn: 'root' })
export class WellnessService {
  private readonly http = inject(HttpClient);
  private readonly pub = `${environment.apiUrl}/api/services`;
  private readonly admin = `${environment.apiUrl}/api/admin/services`;

  // ---------- public ----------

  list(): Observable<ServiceResponse[]> {
    return this.http.get<ServiceResponse[]>(this.pub);
  }

  featured(): Observable<ServiceResponse[]> {
    return this.http.get<ServiceResponse[]>(`${this.pub}/featured`);
  }

  get(id: string): Observable<ServiceResponse> {
    return this.http.get<ServiceResponse>(`${this.pub}/${id}`);
  }

  // ---------- admin ----------

  adminList(page = 0, size = 20): Observable<ServiceResponse[]> {
    return this.http.get<ServiceResponse[]>(this.admin, { params: toParams({ page, size }) });
  }

  adminGet(id: string): Observable<ServiceResponse> {
    return this.http.get<ServiceResponse>(`${this.admin}/${id}`);
  }

  create(body: ServiceRequest): Observable<ServiceResponse> {
    return this.http.post<ServiceResponse>(this.admin, body);
  }

  update(id: string, body: ServiceRequest): Observable<ServiceResponse> {
    return this.http.put<ServiceResponse>(`${this.admin}/${id}`, body);
  }

  activate(id: string): Observable<ServiceResponse> {
    return this.http.patch<ServiceResponse>(`${this.admin}/${id}/activate`, {});
  }

  /** Fails with 400 while the service has pending or approved appointments. */
  deactivate(id: string): Observable<ServiceResponse> {
    return this.http.patch<ServiceResponse>(`${this.admin}/${id}/deactivate`, {});
  }

  uploadImage(id: string, file: File): Observable<ServiceResponse> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<ServiceResponse>(`${this.admin}/${id}/image`, form);
  }

  /** Fails with 400 when the service has any appointment. Deactivate it instead. Returns 204. */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.admin}/${id}`);
  }
}