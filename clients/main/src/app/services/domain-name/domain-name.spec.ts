import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { apiRoutes } from '../../data/api-routes';
import { SkipLoading } from '../../interceptors/loader/loader-interceptor';
import { DomainName } from './domain-name';

describe('DomainName', () => {
  let service: DomainName;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(DomainName);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('checks availability without the full-screen loader', () => {
    service.checkAvailability('sunrise').subscribe();
    const request = http.expectOne(`${apiRoutes.domainName.checkAvailability}?name=sunrise`);

    expect(request.request.context.get(SkipLoading)).toBe(true);
    request.flush(null);
  });

  it('sends the reserved filter only when one is chosen', () => {
    const query = {
      pageSize: 10,
      sortBy: 'name' as const,
      sortDirection: 'asc' as const,
      pageNumber: 1,
    };
    service.list(query).subscribe();
    service.list({ ...query, isReserved: true }).subscribe();
    const [all, reserved] = http.match((request) => request.url === apiRoutes.domainName.list);

    expect(all.request.params.has('isReserved')).toBe(false);
    expect(reserved.request.params.get('isReserved')).toBe('true');
    all.flush({ items: [], totalCount: 0, pageNumber: 1, pageSize: 10 });
    reserved.flush({ items: [], totalCount: 0, pageNumber: 1, pageSize: 10 });
  });

  it('adds and removes reserved names', () => {
    service.addReserved({ name: 'events' }).subscribe();
    service.removeReserved('guid-1').subscribe();
    const add = http.expectOne({ method: 'POST', url: apiRoutes.domainName.reserved });
    const remove = http.expectOne({
      method: 'DELETE',
      url: `${apiRoutes.domainName.reserved}?guid=guid-1`,
    });

    expect(add.request.body).toEqual({ name: 'events' });
    add.flush({ guid: 'guid-1', name: 'events', isReserved: true });
    remove.flush(null);
  });
});
