import { HttpEventType, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { apiRoutes } from '../../data/api-routes';
import { MediaCategory, MediaSource, MediaStatus } from '../../types/enums/media';
import { MediaUploadEvent } from '../../types/interfaces/media';
import { Media } from './media';

describe('Media', () => {
  let service: Media;
  let httpTesting: HttpTestingController;
  const result = {
    guid: 'm1',
    originalFileName: 'guest-photo.jpg',
    fileExtension: 'jpg',
    contentType: 'image/jpeg',
    sizeBytes: 3,
    status: MediaStatus.PENDING,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Media);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('uploads the file as multipart form data and reports progress, then the result', () => {
    const file = new File(['abc'], 'guest-photo.jpg', { type: 'image/jpeg' });
    const events: MediaUploadEvent[] = [];
    service
      .upload({
        file,
        category: MediaCategory.GUEST_PHOTO,
        source: MediaSource.CAMERA,
        organizationGuid: 'org-1',
      })
      .subscribe((event) => events.push(event));

    const request = httpTesting.expectOne(apiRoutes.media.upload);
    const body = request.request.body as FormData;
    expect(request.request.method).toBe('POST');
    expect(body.get('category')).toBe('guest_photo');
    expect(body.get('source')).toBe('camera');
    expect(body.get('organizationGuid')).toBe('org-1');
    expect((body.get('file') as File).name).toBe('guest-photo.jpg');
    request.event({ type: HttpEventType.UploadProgress, loaded: 1, total: 2 });
    request.flush(result);

    expect(events).toEqual([
      { kind: 'progress', percent: 50 },
      { kind: 'done', result },
    ]);
  });

  it('leaves the organization out for owners and managers', () => {
    const file = new File(['abc'], 'scan.pdf', { type: 'application/pdf' });
    service
      .upload({
        file,
        category: MediaCategory.ID_PROOF,
        source: MediaSource.UPLOAD,
        organizationGuid: null,
      })
      .subscribe();

    const request = httpTesting.expectOne(apiRoutes.media.upload);
    expect((request.request.body as FormData).has('organizationGuid')).toBe(false);
    request.flush(result);
  });

  it('reads a file as a blob from the authorized content endpoint', () => {
    let blob: Blob | undefined;
    service
      .toPreviewSource(
        { guid: 'm1', originalFileName: 'id.pdf', contentType: 'application/pdf' },
        'ID front',
      )
      .load()
      .subscribe((content) => (blob = content));

    const request = httpTesting.expectOne(
      (req) => req.url === apiRoutes.media.content && req.params.get('guid') === 'm1',
    );
    expect(request.request.responseType).toBe('blob');
    request.flush(new Blob(['%PDF']));
    expect(blob).toBeInstanceOf(Blob);
  });
});
