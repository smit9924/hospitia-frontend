import { HttpClient, HttpEvent, HttpEventType } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { filter, map, Observable } from 'rxjs';
import { apiRoutes } from '../../data/api-routes';
import {
  FilePreviewSource,
  MediaUploadEvent,
  MediaUploadRequest,
  MediaUploadResult,
} from '../../types/interfaces/media';

/** A stored file's details, as listed by a feature (e.g. a guest's photo). */
export interface StoredMediaReference {
  guid: string;
  originalFileName: string;
  contentType: string;
}

/**
 * HTTP client for the media library: uploads files and reads them back.
 * Files are always read through the authorized content endpoint (with the
 * login token), never through a public URL.
 */
@Injectable({
  providedIn: 'root',
})
export class Media {
  private readonly http = inject(HttpClient);

  /** Uploads a file; emits progress percentages, then the stored file's details. */
  upload(request: MediaUploadRequest): Observable<MediaUploadEvent> {
    const body = new FormData();
    body.append('file', request.file, request.file.name);
    body.append('category', request.category);
    body.append('source', request.source);
    if (request.organizationGuid) {
      body.append('organizationGuid', request.organizationGuid);
    }
    return this.http
      .post<MediaUploadResult>(apiRoutes.media.upload, body, {
        observe: 'events',
        reportProgress: true,
      })
      .pipe(
        map((event: HttpEvent<MediaUploadResult>): MediaUploadEvent | null => {
          if (event.type === HttpEventType.UploadProgress) {
            const percent = event.total ? Math.round((100 * event.loaded) / event.total) : 0;
            return { kind: 'progress', percent };
          }
          if (event.type === HttpEventType.Response && event.body) {
            return { kind: 'done', result: event.body };
          }
          return null;
        }),
        filter((event): event is MediaUploadEvent => event !== null),
      );
  }

  /** Loads a stored file's content. */
  getContent(guid: string): Observable<Blob> {
    return this.http.get(apiRoutes.media.content, { params: { guid }, responseType: 'blob' });
  }

  /** Describes a stored file for the file preview. */
  toPreviewSource(media: StoredMediaReference, label?: string): FilePreviewSource {
    return {
      fileName: media.originalFileName,
      contentType: media.contentType,
      label,
      load: () => this.getContent(media.guid),
    };
  }
}
