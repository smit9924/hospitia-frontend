import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { apiRoutes } from '../../data/api-routes';
import { SkipLoading } from '../../interceptors/loader/loader-interceptor';
import { Website } from './website';

describe('Website', () => {
  let service: Website;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Website);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('passes the organization only for admins (when one is given)', () => {
    service.getOverview(null).subscribe();
    service.getOverview('org-1').subscribe();
    const [member, admin] = http.match((request) => request.url === apiRoutes.website.root);

    expect(member.request.params.keys()).toEqual([]);
    expect(admin.request.params.get('organizationGuid')).toBe('org-1');
    member.flush({});
    admin.flush({});
  });

  it('saves the draft with its base revision and without the full-screen loader', () => {
    service
      .saveDraft(null, { projectData: {}, html: '<p></p>', css: '', baseRevision: 3 })
      .subscribe();
    const request = http.expectOne({ method: 'PUT', url: apiRoutes.website.draft });

    expect(request.request.body.baseRevision).toBe(3);
    expect(request.request.context.get(SkipLoading)).toBe(true);
    request.flush({ revision: 4, updatedAt: '2026-12-30T10:00:00' });
  });

  it('requests a version and restores it by its guid', () => {
    service.getVersion('org-1', 'v-1').subscribe();
    service.restoreToDraft(null, 'v-1').subscribe();
    const version = http.expectOne(`${apiRoutes.website.version}?organizationGuid=org-1&guid=v-1`);
    const restore = http.expectOne({ method: 'POST', url: apiRoutes.website.restore });

    expect(restore.request.body).toEqual({ guid: 'v-1' });
    version.flush({});
    restore.flush({});
  });

  it('uploads an image as multipart form data', () => {
    const file = new File(['x'], 'photo.png', { type: 'image/png' });
    service.uploadAsset(null, file).subscribe();
    const request = http.expectOne({ method: 'POST', url: apiRoutes.website.assetUpload });

    expect((request.request.body as FormData).get('file')).toBeInstanceOf(File);
    request.flush({ guid: 'a', url: 'http://x' });
  });
});
