import { Routes } from '@angular/router';
import { guestGuard } from '../../core/gaurds/auth.gaurds';

// Reuse the same authentication component for login, registration and OAuth.
const authPage = () =>
  import('./auth/auth.component').then(m => m.AuthComponent);

export const PUBLIC_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Wellness Center',
    loadComponent: () =>
      import('./home/home.component').then(m => m.HomeComponent),
  },
  {
    path: 'login',
    title: 'Sign in',
    canActivate: [guestGuard],
    data: { mode: 'login' },
    loadComponent: authPage,
  },
  {
    path: 'register',
    title: 'Create account',
    canActivate: [guestGuard],
    data: { mode: 'register' },
    loadComponent: authPage,
  },
  {
    path: 'forgot-password',
    title: 'Reset password',
    canActivate: [guestGuard],
    data: { mode: 'forgot' },
    loadComponent: authPage,
  },
  {
    path: 'oauth2/callback',
    title: 'Signing in',
    data: { mode: 'oauth' },
    loadComponent: authPage,
  },
];