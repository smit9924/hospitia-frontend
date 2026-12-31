import { Observable } from 'rxjs';
import { GuestMediaType, MediaCategory, MediaSource, MediaStatus } from '../enums/media';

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

/** A file type the media library accepts. */
export interface MediaFileType {
  contentType: string;
  extension: string;
}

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

/** Why a file can't be used for a media category. */
export type MediaFileProblem = 'empty' | 'tooLarge' | 'typeNotAllowed';

/** Data passed to the camera dialog. */
export interface CameraCaptureDialogData {
  /** Dialog title, e.g. "Photo of Asha Rao". */
  title: string;
  /** File name of the captured photo, e.g. "guest-photo.jpg". */
  fileName: string;
  /** Camera to start with: 'user' (front) for portraits, 'environment' (back) for documents. */
  facingMode: 'user' | 'environment';
}

/** What the dialog shows. */
export type CameraState = 'starting' | 'live' | 'captured' | 'error';

/** Data passed to the preview dialog. */
export interface FilePreviewDialogData {
  /** Files to preview; with several, a switch (e.g. Front / Back) is shown. */
  sources: FilePreviewSource[];
  /** Index of the file shown first. */
  initialIndex?: number;
}

/** How a file is shown. */
export type FilePreviewKind = 'image' | 'pdf' | 'unsupported';

/** A stored file's details, as listed by a feature (e.g. a guest's photo). */
export interface StoredMediaReference {
  guid: string;
  originalFileName: string;
  contentType: string;
}
