import { GuestMediaType, MediaCategory } from '../types/enums/media';

/** Largest file the media library accepts (booking service `MEDIA_MAX_FILE_SIZE_BYTES`). */
export const MEDIA_MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

/** Camera captures are scaled so their long side is at most this many pixels. */
export const CAMERA_CAPTURE_MAX_SIDE_PX = 1600;
/** JPEG quality of camera captures (0–1). */
export const CAMERA_CAPTURE_JPEG_QUALITY = 0.85;

/** A file type the media library accepts. */
export interface MediaFileType {
  contentType: string;
  extension: string;
}

export const JPEG: MediaFileType = { contentType: 'image/jpeg', extension: 'jpg' };
export const PNG: MediaFileType = { contentType: 'image/png', extension: 'png' };
export const WEBP: MediaFileType = { contentType: 'image/webp', extension: 'webp' };
export const PDF: MediaFileType = { contentType: 'application/pdf', extension: 'pdf' };

/** File types each category accepts (booking service `media_rules.ALLOWED_FILE_TYPES`). */
export const mediaFileTypes: Record<MediaCategory, readonly MediaFileType[]> = {
  [MediaCategory.GUEST_PHOTO]: [JPEG, PNG, WEBP],
  [MediaCategory.ID_PROOF]: [JPEG, PNG, WEBP, PDF],
};

/** How each guest media slot is labeled, stored and captured. */
export interface GuestMediaTypeOption {
  value: GuestMediaType;
  label: string;
  category: MediaCategory;
  /** Name given to a camera capture of this slot. */
  captureFileName: string;
  /** Camera to start with: the user-facing one for portraits, the back one for documents. */
  facingMode: 'user' | 'environment';
}

/** Guest media slots in display order. */
export const guestMediaTypeOptions: readonly GuestMediaTypeOption[] = [
  {
    value: GuestMediaType.GUEST_PHOTO,
    label: $localize`Guest photo`,
    category: MediaCategory.GUEST_PHOTO,
    captureFileName: 'guest-photo.jpg',
    facingMode: 'user',
  },
  {
    value: GuestMediaType.ID_PROOF_FRONT,
    label: $localize`ID front`,
    category: MediaCategory.ID_PROOF,
    captureFileName: 'id-front.jpg',
    facingMode: 'environment',
  },
  {
    value: GuestMediaType.ID_PROOF_BACK,
    label: $localize`ID back`,
    category: MediaCategory.ID_PROOF,
    captureFileName: 'id-back.jpg',
    facingMode: 'environment',
  },
];

export function getGuestMediaTypeOption(value: GuestMediaType): GuestMediaTypeOption {
  return guestMediaTypeOptions.find((option) => option.value === value) ?? guestMediaTypeOptions[0];
}
