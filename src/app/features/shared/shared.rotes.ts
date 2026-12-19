import { Routes } from '@angular/router';

export const SHARED_ROUTES: Routes = [
  {
    path: 'profile',
    title: 'My profile',
    loadComponent: () => import('./profile/profile.component').then(m => m.ProfileComponent),
  },
];