import { IsoDateTime, Uuid } from './common.models';

export type MediaType = 'IMAGE';
export type MediaSection = 'HOME' | 'ABOUT' | 'GALLERY' | 'SERVICES' | 'TESTIMONIALS';
export const MEDIA_SECTIONS: MediaSection[] = ['HOME', 'ABOUT', 'GALLERY', 'SERVICES', 'TESTIMONIALS'];

export interface MediaUpdateRequest {
  title: string;
  description?: string;
  altText?: string;
  section?: MediaSection;
  displayOrder?: number;
  isActive?: boolean;
  isFeatured?: boolean;
}

/** Fields sent next to the file in the multipart upload (query-style form fields, not JSON). */
export interface MediaUploadRequest {
  title: string;
  section: MediaSection;
  description?: string;
  altText?: string;
  displayOrder?: number;
  isFeatured?: boolean;
}

export interface ReorderItem {
  id: Uuid;
  displayOrder: number;
}

export interface ReorderRequest {
  items: ReorderItem[];
}

export interface MediaResponse {
  id: Uuid;
  title: string;
  description: string | null;
  mediaUrl: string;
  mediaType: MediaType;
  section: MediaSection;
  altText: string | null;
  displayOrder: number;
  isActive: boolean;
  isFeatured: boolean;
  uploadedBy: Uuid | null;         // admin only
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}