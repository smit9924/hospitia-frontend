import { Observable } from 'rxjs';
import { MediaCategory, MediaSource, MediaStatus } from '../enums/media';

/** A file to upload to the media library. */
export interface MediaUploadRequest {
  file: File;
  category: MediaCategory;
  source: MediaSource;
  /** Required when an admin uploads; owners and managers send null. */
  organizationGuid: string | null;
}

/** A file just uploaded; `pending` until a feature links it (e.g. at check-in). */
export interface MediaUploadResult {
  guid: string;
  originalFileName: string;
  fileExtension: string;
  contentType: string;
  sizeBytes: number;
  status: MediaStatus;
}

/** Progress of one upload: a percentage while sending, then the result. */
export type MediaUploadEvent =
  | { kind: 'progress'; percent: number }
  | { kind: 'done'; result: MediaUploadResult };

/**
 * A file the preview dialog can show: it only needs a name, a type and a way
 * to load the content, so any feature can preview any file.
 */
export interface FilePreviewSource {
  /** Shown as the title and used as the download name. */
  fileName: string;
  /** MIME type, e.g. `image/jpeg` or `application/pdf`. */
  contentType: string;
  /** Short label, e.g. "Front" or "Back", when several files are previewed together. */
  label?: string;
  /** Loads the file; called when the preview opens (and on Retry). */
  load: () => Observable<Blob>;
}
