import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatToolbarModule, MatButtonModule, MatIconModule],
  template: `
    <mat-toolbar color="primary" class="nav">
      <a routerLink="/" class="brand">Wellness Center</a>
      <span class="spacer"></span>

      @if (auth.isAdmin()) {
        <a mat-button routerLink="/admin" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Dashboard</a>
        <a mat-button routerLink="/admin/customers" routerLinkActive="active">Customers</a>
        <a mat-button routerLink="/admin/services" routerLinkActive="active">Services</a>
        <a mat-button routerLink="/admin/appointments" routerLinkActive="active">Appointments</a>
        <a mat-button routerLink="/admin/reviews" routerLinkActive="active">Reviews</a>
        <a mat-button routerLink="/admin/media" routerLinkActive="active">Media</a>
        <a mat-button routerLink="/admin/activity-logs" routerLinkActive="active">Logs</a>
        <a mat-button routerLink="/admin/profile" routerLinkActive="active">Profile</a>
      } @else if (auth.isLoggedIn()) {
        <a mat-button routerLink="/user/book" routerLinkActive="active">Book</a>
        <a mat-button routerLink="/user/bookings" routerLinkActive="active">My bookings</a>
        <a mat-button routerLink="/user/profile" routerLinkActive="active">Profile</a>
      }

      @if (auth.isLoggedIn()) {
        <span class="who">{{ auth.user()?.firstName }}</span>
        <button mat-button type="button" (click)="logout()">
          <mat-icon>logout</mat-icon> Logout
        </button>
      } @else {
        <a mat-button routerLink="/login">Login</a>
        <a mat-stroked-button routerLink="/register">Register</a>
      }
    </mat-toolbar>

    <main class="page">
      <router-outlet />
    </main>
  `,
  styles: [`
    .nav { position: sticky; top: 0; z-index: 10; flex-wrap: wrap; gap: 4px; }
    .brand { color: inherit; text-decoration: none; font-weight: 600; font-size: 1.1rem; margin-right: 16px; }
    .spacer { flex: 1 1 auto; }
    .who { margin: 0 8px; opacity: 0.85; }
    .active { background: rgba(255, 255, 255, 0.18); }
    .page { max-width: 1200px; margin: 0 auto; padding: 24px 16px; }
  `],
})
export class AppComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  logout(): void {
    this.auth.logout().subscribe(() => this.router.navigateByUrl('/'));
  }
}