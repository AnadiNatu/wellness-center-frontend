import { AppointmentStatus } from './appointment.models';
import { UserResponse, UserRole } from './auth.models';
import { IsoDate, IsoDateTime, Uuid } from './common.models';

export interface ContactRequest {
  name: string;                    // max 100
  email: string;
  phoneNumber?: string;            // max 30
  subject: string;                 // max 150
  message: string;                 // max 3000
  category?: string;               // max 50
}

export interface PageResponse<T> {
  length: number;
  items: T[];
  total: number;
  page: number;
  size: number;
}

export interface DashboardResponse {
  totalCustomers: number;
  newCustomersLast7Days: number;
  activeServices: number;
  pendingApprovals: number;
  upcomingAppointments: number;
  todaySessions: number;
  todayParticipants: number;
  appointmentsByStatus: Record<AppointmentStatus, number>;
  pendingReviews: number;
  approvedReviews: number;
  averageRating: number;
  generatedAt: IsoDateTime;
}

export type Segment = 'LOYAL' | 'ACTIVE' | 'LAPSED' | 'NEW_LEAD' | 'NEVER_BOOKED';
export type Scope = 'ALL' | 'UPCOMING' | 'PREVIOUS' | 'PENDING';
export const SCOPES: Scope[] = ['ALL', 'UPCOMING', 'PREVIOUS', 'PENDING'];

export interface CustomerSummary {
  id: Uuid;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string | null;
  countryCode: string | null;
  profilePhotoUrl: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  isActive: boolean;
  isApproved: boolean;
  isBookingEnabled: boolean;
  isNotificationEnabled: boolean;
  createdAt: IsoDateTime;
  lastLoginAt: IsoDateTime | null;
  totalBookings: number;
  completedBookings: number;
  lastBookingDate: IsoDate | null;
  segment: Segment;
}

export interface CustomerProfile {
  user: UserResponse;
  totalBookings: number;
  completedBookings: number;
  lastBookingDate: IsoDate | null;
  segment: Segment;
  upcomingAppointments: number;
  pendingAppointments: number;
}

export interface ServicePopularity {
  serviceId: Uuid;
  serviceName: string;
  bookings: number;
  seats: number;
}

export interface DayCountDto {
  date: IsoDate;
  bookings: number;
}

export interface ServiceRatingDto {
  serviceId: Uuid;
  serviceName: string;
  reviews: number;
  averageRating: number;
}

export interface ReviewAnalytics {
  approvedReviews: number;
  averageRating: number;
  ratingDistribution: Record<number, number>;   // keys 1..5
  pending: number;
  rejected: number;
  hidden: number;
  byService: ServiceRatingDto[];
}

export interface ReportResponse {
  from: IsoDate;
  to: IsoDate;
  totalAppointments: number;
  byStatus: Record<AppointmentStatus, number>;
  cancelled: number;
  cancellationRatePercent: number;
  totalSeatsBooked: number;
  servicePopularity: ServicePopularity[];
  bookingsPerDay: DayCountDto[];
  reviews: ReviewAnalytics;
}

export interface ActivityLogResponse {
  id: Uuid;
  userId: Uuid | null;
  userRole: UserRole | null;
  action: string;
  module: string;
  description: string;
  entityType: string | null;
  entityId: Uuid | null;
  ipAddress: string | null;
  userAgent: string | null;
  traceId: string | null;
  createdAt: IsoDateTime;
}

export interface ActivityLogFilter {
  userId?: Uuid;
  role?: UserRole;
  module?: string;                 // APPOINTMENT, AUTH, CONTACT, MEDIA, REVIEW, SERVICE, USER, ADMIN
  entityType?: string;
  entityId?: Uuid;
  from?: IsoDate;
  to?: IsoDate;
  page?: number;
  size?: number;
}