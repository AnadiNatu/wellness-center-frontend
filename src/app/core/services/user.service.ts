import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PermissionsRequest, UpdateProfileRequest, UserResponse } from '../models/auth.models';
import { toParams } from '../models/common.models';
import { AuthService } from './auth.service';

/** UserController (own profile, USER or ADMIN) + the user endpoints of AdminController. */
@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly users = `${environment.apiUrl}/api/users`;
  private readonly admin = `${environment.apiUrl}/api/admin/users`;

  // ---------- own profile ----------

  profile(): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.users}/profile`).pipe(tap(u => this.auth.updateUser(u)));
  }

  update(body: UpdateProfileRequest): Observable<UserResponse> {
    return this.http.put<UserResponse>(`${this.users}/profile/update`, body).pipe(tap(u => this.auth.updateUser(u)));
  }

  /** JPEG, PNG or WEBP, max 5 MB. Replaces the current photo. */
  uploadPhoto(file: File): Observable<UserResponse> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<UserResponse>(`${this.users}/profile/photo`, form).pipe(tap(u => this.auth.updateUser(u)));
  }

  deletePhoto(): Observable<UserResponse> {
    return this.http.delete<UserResponse>(`${this.users}/profile/photo/delete`).pipe(tap(u => this.auth.updateUser(u)));
  }

  // ---------- admin ----------

  adminList(page = 0, size = 20): Observable<UserResponse[]> {
    return this.http.get<UserResponse[]>(this.admin, { params: toParams({ page, size }) });
  }

  adminGet(id: string): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.admin}/${id}`);
  }

  /** PATCH (not GET). Send only the flags you want to change. */
  updatePermissions(id: string, body: PermissionsRequest): Observable<UserResponse> {
    return this.http.patch<UserResponse>(`${this.admin}/${id}/permissions`, body);
  }
}