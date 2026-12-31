import { JPEG, mediaFileTypes, PDF, PNG, WEBP } from '../data/media-options';
import { MediaCategory } from '../types/enums/media';
import { MediaFileProblem, MediaFileType } from '../types/interfaces/media';

/** Largest file the media library accepts (booking service `MEDIA_MAX_FILE_SIZE_BYTES`). */
export const MEDIA_MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

/**
 * Recognizes a file type from its first bytes (its signature), like the
 * backend does, so a renamed file is refused before it is uploaded.
 */
export function detectMediaFileType(bytes: Uint8Array): MediaFileType | null {
  const startsWith = (signature: number[], offset = 0) =>
    signature.every((byte, index) => bytes[offset + index] === byte);
  if (startsWith([0xff, 0xd8, 0xff])) {
    return JPEG;
  }
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return PNG;
  }
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) {
    return WEBP;
  }
  if (startsWith([0x25, 0x50, 0x44, 0x46, 0x2d])) {
    return PDF;
  }
  return null;
}

/** Checks a file's size and content type for a media category; null when it can be uploaded. */
export async function checkMediaFile(
  file: Blob,
  category: MediaCategory,
): Promise<MediaFileProblem | null> {
  if (file.size === 0) {
    return 'empty';
  }
  if (file.size > MEDIA_MAX_FILE_SIZE_BYTES) {
    return 'tooLarge';
  }
  const fileType = detectMediaFileType(await readBytes(file.slice(0, 12)));
  return fileType && mediaFileTypes[category].includes(fileType) ? null : 'typeNotAllowed';
}

/** Value for a file input's `accept` attribute, e.g. "image/jpeg,image/png,.jpg,.png". */
export function mediaAcceptAttribute(category: MediaCategory): string {
  const types = mediaFileTypes[category];
  return [
    ...types.map((type) => type.contentType),
    ...types.map((type) => `.${type.extension}`),
  ].join(',');
}

/** Localized message for a file problem. */
export function mediaFileProblemMessage(
  problem: MediaFileProblem,
  category: MediaCategory,
): string {
  switch (problem) {
    case 'empty':
      return $localize`The file is empty.`;
    case 'tooLarge':
      return $localize`The file is larger than 5 MB.`;
    case 'typeNotAllowed':
      return category === MediaCategory.ID_PROOF
        ? $localize`Use a JPEG, PNG, WebP image or a PDF.`
        : $localize`Use a JPEG, PNG or WebP image.`;
  }
}

/** Reads a (small) blob's bytes; FileReader works in every browser and in test environments. */
function readBytes(blob: Blob): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });
}
