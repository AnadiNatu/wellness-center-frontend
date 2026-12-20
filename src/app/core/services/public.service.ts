import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MessageResponse } from '../models/auth.models';
import { StatusResponse, TestResponse } from '../models/common.models';
import { ContactRequest } from '../models/activity-log.models';

/** Contact form (PublicController) + HealthController. No login needed. */
@Injectable({ providedIn: 'root' })
export class PublicService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  /** Limited to 5 per hour per IP and 3 per hour per email (429 after that). */
  contact(body: ContactRequest): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${this.api}/api/contact`, body);
  }

  health(): Observable<StatusResponse> {
    return this.http.get<StatusResponse>(`${this.api}/api/health`).pipe(catchError(() => of(this.down())));
  }

  test(): Observable<TestResponse> {
    return this.http.get<TestResponse>(`${this.api}/api/health/test`);
  }

  /** The backend answers 503 with {status:"DOWN"}; that is turned into a normal DOWN value here. */
  database(): Observable<StatusResponse> {
    return this.http.get<StatusResponse>(`${this.api}/api/health/database`).pipe(catchError(() => of(this.down())));
  }

  redis(): Observable<StatusResponse> {
    return this.http.get<StatusResponse>(`${this.api}/api/health/redis`).pipe(catchError(() => of(this.down())));
  }

  private down(): StatusResponse {
    return { status: 'DOWN' };
  }
}