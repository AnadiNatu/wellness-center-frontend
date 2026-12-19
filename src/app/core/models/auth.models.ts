import { IsoDate, Uuid, IsoDateTime } from "./common.models";

export type UserRole = 'ADMIN' | 'USER';
export type Gender = 'MALE' | 'FEMALE' | 'OTHER';
export const GENDERS: Gender[] = ['MALE', 'FEMALE', 'OTHER'];

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;          // min 8 characters
  phoneNumber?: string;
  countryCode?: string;
}

export interface UpdateProfileRequest {
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  countryCode?: string;
  dateOfBirth?: IsoDate;
  gender?: Gender;
  bio?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
}

export interface PermissionsRequest {
  isActive?: boolean;
  isApproved?: boolean;
  isBookingEnabled?: boolean;
  isReviewEnabled?: boolean;
  isNotificationEnabled?: boolean;
}

export interface UserResponse {
  id: Uuid;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string | null;
  countryCode: string | null;
  dateOfBirth: IsoDate | null;
  gender: Gender | null;
  role: UserRole;
  profilePhotoUrl: string | null;
  bio: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  postalCode: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  isActive: boolean;
  isApproved: boolean;
  isBookingEnabled: boolean;
  isReviewEnabled: boolean;
  isNotificationEnabled: boolean;
  createdAt: IsoDateTime;
  lastLoginAt: IsoDateTime | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RefreshRequest {
  refreshToken: string;
}

export interface EmailRequest {
  email: string;
}

export interface EmailOtpRequest {
  email: string;
  otp: string;
}

export interface PhoneRequest {
  phoneNumber: string;       // exactly as registered
}

export interface PhoneOtpRequest {
  phoneNumber: string;
  otp: string;
}

export interface ResetPasswordRequest {
  email: string;
  otp: string;
  newPassword: string;       // min 8 characters
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;       // min 8 characters
}

export interface MessageResponse {
  message: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  accessExpiresInSeconds: number;
  refreshExpiresInSeconds: number;
  user: UserResponse;
}