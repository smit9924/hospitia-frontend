import { GuestMediaType, MediaCategory } from '../types/enums/media';
import { GuestMediaTypeOption, MediaFileType } from '../types/interfaces/media';

export const JPEG: MediaFileType = { contentType: 'image/jpeg', extension: 'jpg' };
export const PNG: MediaFileType = { contentType: 'image/png', extension: 'png' };
export const WEBP: MediaFileType = { contentType: 'image/webp', extension: 'webp' };
export const PDF: MediaFileType = { contentType: 'application/pdf', extension: 'pdf' };

/** File types each category accepts (booking service `media_rules.ALLOWED_FILE_TYPES`). */
export const mediaFileTypes: Record<MediaCategory, readonly MediaFileType[]> = {
  [MediaCategory.GUEST_PHOTO]: [JPEG, PNG, WEBP],
  [MediaCategory.ID_PROOF]: [JPEG, PNG, WEBP, PDF],
};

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
