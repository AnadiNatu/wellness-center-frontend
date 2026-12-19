import { IsoDateTime, Uuid } from './common.models';

export interface ReviewRequest {
  appointmentId: Uuid;             // must be your COMPLETED appointment
  rating: number;                  // 1..5
  title?: string;                  // max 150
  comment?: string;                // max 2000
}

export interface ReviewUpdateRequest {
  rating: number;
  title?: string;
  comment?: string;
}

export interface ReplyRequest {
  reply: string;                   // max 2000
}

export interface ReviewResponse {
  id: Uuid;
  serviceId: Uuid;
  serviceName: string;
  userId: Uuid | null;             // admin / owner only
  appointmentId: Uuid | null;      // admin / owner only
  reviewerName: string;            // public view: "Anna K."
  rating: number;
  title: string | null;
  comment: string | null;
  adminReply: string | null;
  isApproved: boolean | null;      // admin / owner only
  isVisible: boolean | null;       // admin / owner only
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface ReviewFilter {
  serviceId?: Uuid;
  approved?: boolean;
  visible?: boolean;               // approved=false + visible=true is pending, both false is rejected
  page?: number;
  size?: number;
}