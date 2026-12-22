import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AppointmentFilter, AppointmentResponse, AppointmentStatus, BookingRequest, MeetingLinkRequest,
  RescheduleRequest, SessionResponse,
} from '../models/appointment.models';
import { toParams } from '../models/common.models';

/** AppointmentController (user) + the appointment endpoints of AdminController. */
@Injectable({ providedIn: 'root' })
export class AppointmentService {
  private readonly http = inject(HttpClient);
  private readonly user = `${environment.apiUrl}/api/appointments`;
  private readonly admin = `${environment.apiUrl}/api/admin/appointments`;

  // ---------- user ----------

  /** from / to are yyyy-MM-dd. Defaults on the server: today .. today + 14 days, max 31 days. */
  sessions(serviceId: string, from?: string, to?: string): Observable<SessionResponse[]> {
    return this.http.get<SessionResponse[]>(`${this.user}/available-sessions`, {
      params: toParams({ serviceId, from, to }),
    });
  }

  book(body: BookingRequest): Observable<AppointmentResponse> {
    return this.http.post<AppointmentResponse>(this.user, body);
  }

  myBookings(status?: AppointmentStatus, page = 0, size = 20): Observable<AppointmentResponse[]> {
    return this.http.get<AppointmentResponse[]>(`${this.user}/my-bookings`, {
      params: toParams({ status, page, size }),
    });
  }

  one(id: string): Observable<AppointmentResponse> {
    return this.http.get<AppointmentResponse>(`${this.user}/${id}`);
  }

  /** Allowed until app.booking.cancel-hours-before (default 24 hours) before the session. */
  cancel(id: string, reason?: string): Observable<AppointmentResponse> {
    return this.http.post<AppointmentResponse>(`${this.user}/${id}/cancel`, { reason });
  }

  // ---------- admin ----------

  adminList(filter: AppointmentFilter = {}): Observable<AppointmentResponse[]> {
    return this.http.get<AppointmentResponse[]>(this.admin, {
      params: toParams({ page: 0, size: 20, ...filter }),
    });
  }

  adminGet(id: string): Observable<AppointmentResponse> {
    return this.http.get<AppointmentResponse>(`${this.admin}/${id}`);
  }

  approve(id: string, notes?: string): Observable<AppointmentResponse> {
    return this.http.patch<AppointmentResponse>(`${this.admin}/${id}/approve`, { notes });
  }

  reject(id: string, reason?: string): Observable<AppointmentResponse> {
    return this.http.patch<AppointmentResponse>(`${this.admin}/${id}/reject`, { reason });
  }

  reschedule(id: string, body: RescheduleRequest): Observable<AppointmentResponse> {
    return this.http.patch<AppointmentResponse>(`${this.admin}/${id}/reschedule`, body);
  }

  adminCancel(id: string, reason?: string): Observable<AppointmentResponse> {
    return this.http.patch<AppointmentResponse>(`${this.admin}/${id}/cancel`, { reason });
  }

  /** Only for APPROVED bookings whose start time has passed. */
  complete(id: string): Observable<AppointmentResponse> {
    return this.http.patch<AppointmentResponse>(`${this.admin}/${id}/complete`, {});
  }

  meetingLink(id: string, body: MeetingLinkRequest): Observable<AppointmentResponse> {
    return this.http.put<AppointmentResponse>(`${this.admin}/${id}/meeting-link`, body);
  }

  notes(id: string, notes: string): Observable<AppointmentResponse> {
    return this.http.patch<AppointmentResponse>(`${this.admin}/${id}/notes`, { notes });
  }
}