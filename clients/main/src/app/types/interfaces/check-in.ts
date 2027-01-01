import { GuestMediaType, MediaSource } from '../enums/media';
import { BookingGuest } from './booking';

/** Where a slot's file is in the upload. */
export type CheckInUploadStatus = 'idle' | 'uploading' | 'uploaded' | 'failed';

/** Step of "Complete check-in": photos, then ID proofs, then the check-in itself. */
export type CheckInStage = 'idle' | 'photos' | 'idProofs' | 'checkingIn';

/** One file to capture for a guest at check-in: their photo, ID front or ID back. */
export interface CheckInSlot {
  /** `<guest guid>:<media type>`, unique on the page. */
  id: string;
  guestGuid: string;
  guestName: string;
  mediaType: GuestMediaType;
  required: boolean;
  /** The captured or chosen file; kept in the browser until "Complete check-in". */
  file: File | null;
  source: MediaSource;
  /** Object URL for an image thumbnail; null for PDFs and empty slots. */
  previewUrl: string | null;
  /** Localized reason the file was refused or its upload failed. */
  problem: string | null;
  uploadStatus: CheckInUploadStatus;
  uploadPercent: number;
  /** Set once uploaded, so a retry never sends the file again. */
  mediaGuid: string | null;
}

/** A guest card of the page with its capture slots. */
export interface CheckInGuest {
  guest: BookingGuest;
  isPrimary: boolean;
  slots: CheckInSlot[];
}
