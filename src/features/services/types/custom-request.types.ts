
export type CustomRequestType = "BROKEN_PART" | "FROM_IMAGE";

export type CustomRequestStatus =
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "NEEDS_INFO"
  | "REJECTED"
  | "QUOTED";

export type { QuoteStatus } from "./quote.types";

export interface Measurements {
  lengthMm?: number;
  widthMm?: number;
  heightMm?: number;
  thicknessMm?: number;
  holeDiameterMm?: number;
  notes?: string;
}

export interface RequestAttachment {
  id: string;
  fileName: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  sizeBytes: number;
  contentUrl: string;
}

export interface CustomRequest {
  id: string;
  customerId: string;
  type: CustomRequestType;
  title: string;
  description: string;
  quantity: number;
  measurements: Measurements | null;
  preferredMaterial?: string | null;
  preferredColor?: string | null;
  status: CustomRequestStatus;
  reviewNote: string | null;
  rejectionReason: string | null;
  quoteId: string | null;
  attachments: RequestAttachment[];
  createdAt: string;
  updatedAt: string;
  sourceRequestId?: string | null;
}

export type PreferredMaterial = "PLA" | "PETG" | "TPU" | "OTHER" | "NOT_SURE";

export type PreferredColor =
  | "BLACK" | "WHITE" | "GRAY" | "RED" | "BLUE" | "GREEN"
  | "YELLOW" | "SILVER" | "MULTICOLOR" | "OTHER" | "NOT_SURE";

export interface CreateCustomRequestInput {
  preferredMaterial?: PreferredMaterial;
  preferredColor?: PreferredColor;
  type: CustomRequestType;
  title: string;
  description: string;
  quantity: number;
  measurements?: Measurements;
  photos: File[];
  sourceRequestId?: string;
}

export interface ResubmitCustomRequestInput {
  status: "SUBMITTED";
  title?: string;
  description?: string;
  quantity?: number;
  measurements?: Measurements;
  photos?: File[];
  removeAttachmentIds?: string[];
}
