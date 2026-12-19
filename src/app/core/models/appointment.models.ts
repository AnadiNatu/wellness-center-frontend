import { IsoDate, IsoDateTime, IsoTime, Uuid } from './common.models';

export type BookingType = 'INDIVIDUAL' | 'GROUP';
export type AppointmentStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';

export const BOOKING_TYPES: BookingType[] = ['INDIVIDUAL', 'GROUP'];
export const APPOINTMENT_STATUSES: AppointmentStatus[] = [
  'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'COMPLETED',
];

export interface ParticipantDto {
  name: string;
  phone?: string | null;
}

export interface BookingRequest {
  serviceId: Uuid;
  appointmentDate: IsoDate;        // yyyy-MM-dd
  startTime: string;               // HH:mm, must match a service slot
  bookingType: BookingType;
  numberOfParticipants?: number;   // GROUP only, minimum 2
  participantDetails?: ParticipantDto[];
  userNotes?: string;
}

export interface CancelRequest {
  reason?: string;
}

export interface RejectRequest {
  reason?: string;
}

export interface NotesRequest {
  notes?: string;
}

export interface RescheduleRequest {
  appointmentDate: IsoDate;
  startTime: string;
}

export interface MeetingLinkRequest {
  meetingLink?: string;
  meetingPlatform?: string;
  location?: string;
}

export interface SessionResponse {
  sessionGroupId: Uuid;
  serviceId: Uuid;
  serviceName: string;
  date: IsoDate;
  startTime: IsoTime;
  endTime: IsoTime;
  location: string | null;
  meetingPlatform: string | null;
  capacity: number;
  reservedSeats: number;
  remainingSeats: number;
  bookable: boolean;
}

export interface AppointmentResponse {
  id: Uuid;
  bookingReference: string;
  userId: Uuid;
  customerName: string | null;     // admin only
  customerEmail: string | null;    // admin only
  customerPhone: string | null;    // admin only
  serviceId: Uuid;
  serviceName: string;
  sessionGroupId: Uuid;
  appointmentDate: IsoDate;
  startTime: IsoTime;
  endTime: IsoTime;
  bookingType: BookingType;
  numberOfParticipants: number;
  maxParticipants: number | null;
  participantDetails: ParticipantDto[];
  appointmentStatus: AppointmentStatus;
  meetingLink: string | null;      // users only get it once APPROVED
  meetingPlatform: string | null;
  location: string | null;
  adminNotes: string | null;       // admin only
  userNotes: string | null;
  rejectionReason: string | null;
  cancellationReason: string | null;
  approvedAt: IsoDateTime | null;
  cancelledAt: IsoDateTime | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface AppointmentFilter {
  status?: AppointmentStatus;
  serviceId?: Uuid;
  userId?: Uuid;
  date?: IsoDate;
  ref?: string;                    // booking reference
  page?: number;
  size?: number;
}