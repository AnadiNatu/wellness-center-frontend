import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { environment } from "../../../environments/environment";
import { DashboardResponse, PageResponse, CustomerSummary, CustomerProfile, Scope, ActivityLogResponse, ReportResponse, ActivityLogFilter } from "../models/activity-log.models";
import { AppointmentResponse } from "../models/appointment.models";
import { toParams } from "../models/common.models";
import { ReviewResponse } from "../models/review.models";

@Injectable({ providedIn: 'root' })
export class InsightsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/api/admin`;

  /** Cached 2 minutes on the server. refresh=true rebuilds it. */
  dashboard(refresh = false): Observable<DashboardResponse> {
    return this.http.get<DashboardResponse>(`${this.base}/dashboard`, { params: toParams({ refresh }) });
  }

  customers(q?: string, page = 0, size = 20): Observable<PageResponse<CustomerSummary>> {
    return this.http.get<PageResponse<CustomerSummary>>(`${this.base}/crm/customers`, {
      params: toParams({ q, page, size }),
    });
  }

  customer(id: string): Observable<CustomerProfile> {
    return this.http.get<CustomerProfile>(`${this.base}/crm/customers/${id}`);
  }

  customerBookings(id: string, scope: Scope = 'ALL', page = 0, size = 20): Observable<PageResponse<AppointmentResponse>> {
    return this.http.get<PageResponse<AppointmentResponse>>(`${this.base}/crm/customers/${id}/bookings`, {
      params: toParams({ scope, page, size }),
    });
  }

  customerReviews(id: string, page = 0, size = 20): Observable<ReviewResponse[]> {
    return this.http.get<ReviewResponse[]>(`${this.base}/crm/customers/${id}/reviews`, {
      params: toParams({ page, size }),
    });
  }

  customerActivity(id: string, page = 0, size = 20): Observable<ActivityLogResponse[]> {
    return this.http.get<ActivityLogResponse[]>(`${this.base}/crm/customers/${id}/activity`, {
      params: toParams({ page, size }),
    });
  }

  /** LOYAL, ACTIVE, LAPSED, NEW_LEAD, NEVER_BOOKED with counts. Cached 5 minutes on the server. */
  segments(): Observable<Record<string, number>> {
    return this.http.get<Record<string, number>>(`${this.base}/crm/segments`);
  }

  /** Approval queue (PENDING, oldest first) and UPCOMING / PREVIOUS lists across all customers. */
  crmAppointments(scope: Scope = 'PENDING', userId?: string, page = 0, size = 20): Observable<PageResponse<AppointmentResponse>> {
    return this.http.get<PageResponse<AppointmentResponse>>(`${this.base}/crm/appointments`, {
      params: toParams({ scope, userId, page, size }),
    });
  }

  /** from / to are yyyy-MM-dd. Default: last 30 days. Max range 366 days. */
  reports(from?: string, to?: string): Observable<ReportResponse> {
    return this.http.get<ReportResponse>(`${this.base}/crm/reports`, { params: toParams({ from, to }) });
  }

activityLogs(
  filter: ActivityLogFilter = {}
): Observable<PageResponse<ActivityLogResponse>> {
  return this.http.get<PageResponse<ActivityLogResponse>>(
    `${this.base}/activity-logs`,
    {
      params: toParams({
        page: 0,
        size: 50,
        ...filter
      }),
    }
  );
}
}