import { Routes } from '@angular/router';

export const USER_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'book',
  },
  {
    path: 'book',
    title: 'Book a session',
    loadComponent: () =>
      import('./booking/booking.component')
        .then(m => m.BookingComponent),
  },
  {
    path: 'bookings',
    title: 'My bookings and reviews',
    loadComponent: () =>
      import('./my-bookings/my-bookings.component')
        .then(m => m.MyBookingsComponent),
  },
  {
    path: 'profile',
    title: 'My profile',
    loadComponent: () =>
      import('../shared/profile/profile.component')
        .then(m => m.ProfileComponent),
  },
];