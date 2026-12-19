import { Uuid, IsoDateTime } from "./common.models";

export type ServiceType =
  | 'YOGA' | 'MEDITATION' | 'PRANAYAMA' | 'PERSONAL_TRAINING'
  | 'THERAPEUTIC' | 'STRESS_MANAGEMENT' | 'WEIGHT_MANAGEMENT' | 'CORPORATE_WELLNESS';
export type DifficultyLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'ALL_LEVELS';
export type DayOfWeek =
  | 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';

export const SERVICE_TYPES: ServiceType[] = [
  'YOGA', 'MEDITATION', 'PRANAYAMA', 'PERSONAL_TRAINING',
  'THERAPEUTIC', 'STRESS_MANAGEMENT', 'WEIGHT_MANAGEMENT', 'CORPORATE_WELLNESS',
];
export const DIFFICULTY_LEVELS: DifficultyLevel[] = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ALL_LEVELS'];
export const DAYS_OF_WEEK: DayOfWeek[] = [
  'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY',
];

export interface SlotDto {
  dayOfWeek: DayOfWeek;
  startTime: string;               // HH:mm
  location?: string | null;
  meetingPlatform?: string | null;
  meetingLink?: string | null;     // hidden (null) in public responses
}

export interface ServiceRequest {
  serviceName: string;
  shortDescription?: string;
  description?: string;
  benefits?: string;
  durationMinutes: number;         // >= 1
  price: number;                   // >= 0
  currency?: string;
  serviceType: ServiceType;
  difficultyLevel?: DifficultyLevel;
  maxParticipants: number;         // >= 1
  isActive?: boolean;
  isFeatured?: boolean;
  displayOrder?: number;
  availabilitySlots?: SlotDto[];   // omit to keep, [] to clear
}

export interface ServiceResponse {
  id: Uuid;
  serviceName: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  benefits: string | null;
  durationMinutes: number;
  price: number;
  currency: string;
  serviceType: ServiceType;
  difficultyLevel: DifficultyLevel;
  serviceImageUrl: string | null;
  maxParticipants: number;
  isActive: boolean;
  isFeatured: boolean;
  displayOrder: number;
  availabilitySlots: SlotDto[];
  createdBy: Uuid | null;          // admin only
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}