import { JPEG, PDF, PNG, WEBP } from '../data/media-options';
import { MediaCategory } from '../types/enums/media';
import {
  checkMediaFile,
  detectMediaFileType,
  MEDIA_MAX_FILE_SIZE_BYTES,
  mediaAcceptAttribute,
  mediaFileProblemMessage,
} from './media-file';

const bytes = (...values: number[]) => new Uint8Array(values);
const file = (content: BlobPart[], name = 'file') => new File(content, name);

describe('media-file', () => {
  it('recognizes JPEG, PNG, WebP and PDF by their signature', () => {
    expect(detectMediaFileType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe(JPEG);
    expect(detectMediaFileType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe(PNG);
    expect(
      detectMediaFileType(bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50)),
    ).toBe(WEBP);
    expect(detectMediaFileType(new TextEncoder().encode('%PDF-1.7'))).toBe(PDF);
    expect(detectMediaFileType(new TextEncoder().encode('hello'))).toBeNull();
  });

  it('accepts an image as a guest photo and a PDF as an ID proof', async () => {
    const jpeg = file([bytes(0xff, 0xd8, 0xff, 0xe0, 1, 2, 3)]);
    const pdf = file(['%PDF-1.4 sample']);

    expect(await checkMediaFile(jpeg, MediaCategory.GUEST_PHOTO)).toBeNull();
    expect(await checkMediaFile(pdf, MediaCategory.ID_PROOF)).toBeNull();
    expect(await checkMediaFile(pdf, MediaCategory.GUEST_PHOTO)).toBe('typeNotAllowed');
  });

  it('refuses empty, oversized and renamed files', async () => {
    expect(await checkMediaFile(file([]), MediaCategory.GUEST_PHOTO)).toBe('empty');
    const tooLarge = file([new Uint8Array(MEDIA_MAX_FILE_SIZE_BYTES + 1)]);
    expect(await checkMediaFile(tooLarge, MediaCategory.ID_PROOF)).toBe('tooLarge');
    const renamed = file(['just text'], 'photo.jpg');
    expect(await checkMediaFile(renamed, MediaCategory.GUEST_PHOTO)).toBe('typeNotAllowed');
  });

  it('builds the file input accept list and localized messages per category', () => {
    expect(mediaAcceptAttribute(MediaCategory.ID_PROOF)).toContain('application/pdf');
    expect(mediaAcceptAttribute(MediaCategory.GUEST_PHOTO)).not.toContain('pdf');
    expect(mediaFileProblemMessage('tooLarge', MediaCategory.GUEST_PHOTO)).toBe(
      'The file is larger than 5 MB.',
    );
    expect(mediaFileProblemMessage('typeNotAllowed', MediaCategory.ID_PROOF)).toBe(
      'Use a JPEG, PNG, WebP image or a PDF.',
    );
  });
});
