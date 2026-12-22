import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { toParams } from '../models/common.models';
import { ReviewFilter, ReviewRequest, ReviewResponse, ReviewUpdateRequest } from '../models/review.models';

/** ReviewController (public + user) + the review endpoints of AdminController. */
@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/api/reviews`;
  private readonly admin = `${environment.apiUrl}/api/admin/reviews`;

  // ---------- public ----------

  /** Approved and visible reviews only. */
  list(serviceId?: string, page = 0, size = 10): Observable<ReviewResponse[]> {
    return this.http.get<ReviewResponse[]>(this.base, { params: toParams({ serviceId, page, size }) });
  }

  featured(): Observable<ReviewResponse[]> {
    return this.http.get<ReviewResponse[]>(`${this.base}/featured`);
  }

  // ---------- user ----------

  mine(page = 0, size = 20): Observable<ReviewResponse[]> {
    return this.http.get<ReviewResponse[]>(`${this.base}/my`, { params: toParams({ page, size }) });
  }

  submit(body: ReviewRequest): Observable<ReviewResponse> {
    return this.http.post<ReviewResponse>(this.base, body);
  }

  /** Editing sends the review back to moderation. */
  update(id: string, body: ReviewUpdateRequest): Observable<ReviewResponse> {
    return this.http.put<ReviewResponse>(`${this.base}/${id}`, body);
  }

  // ---------- admin ----------

  adminList(filter: ReviewFilter = {}): Observable<ReviewResponse[]> {
    return this.http.get<ReviewResponse[]>(this.admin, { params: toParams({ page: 0, size: 20, ...filter }) });
  }

  adminFeatured(): Observable<ReviewResponse[]> {
    return this.http.get<ReviewResponse[]>(`${this.admin}/featured`);
  }

  approve(id: string): Observable<ReviewResponse> {
    return this.http.patch<ReviewResponse>(`${this.admin}/${id}/approve`, {});
  }

  reject(id: string): Observable<ReviewResponse> {
    return this.http.patch<ReviewResponse>(`${this.admin}/${id}/reject`, {});
  }

  hide(id: string): Observable<ReviewResponse> {
    return this.http.patch<ReviewResponse>(`${this.admin}/${id}/hide`, {});
  }

  reply(id: string, reply: string): Observable<ReviewResponse> {
    return this.http.patch<ReviewResponse>(`${this.admin}/${id}/reply`, { reply });
  }
}