import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiRoutes } from '../../data/api-routes';
import { SkipLoading } from '../../interceptors/loader/loader-interceptor';
import {
  DomainNameListQuery,
  DomainNameListResponse,
  DomainNameResponse,
  ReservedDomainNameCreateRequest,
} from '../../types/interfaces/domain-name';

/** HTTP client for organization subdomains and the names the platform reserves. */
@Injectable({
  providedIn: 'root',
})
export class DomainName {
  private readonly http = inject(HttpClient);

  /**
   * Checks whether a subdomain can be given to a new organization. Completes
   * when it can; fails with an error code when it is invalid, taken or reserved.
   * Runs while the user types, so it shows no full-screen loader.
   */
  checkAvailability(name: string): Observable<null> {
    return this.http.get<null>(apiRoutes.domainName.checkAvailability, {
      params: { name },
      context: new HttpContext().set(SkipLoading, true),
    });
  }

  /** Lists all domain names with the organization each is assigned to (admins only). */
  list(query: DomainNameListQuery): Observable<DomainNameListResponse> {
    return this.http.get<DomainNameListResponse>(apiRoutes.domainName.list, {
      params: {
        pageSize: query.pageSize,
        sortBy: query.sortBy,
        sortDirection: query.sortDirection,
        pageNumber: query.pageNumber,
        searchTerm: query.searchTerm ?? '',
        ...(query.isReserved === undefined ? {} : { isReserved: query.isReserved }),
      },
    });
  }

  /** Reserves a name so no organization can use it (admins only). */
  addReserved(request: ReservedDomainNameCreateRequest): Observable<DomainNameResponse> {
    return this.http.post<DomainNameResponse>(apiRoutes.domainName.reserved, request);
  }

  /** Removes a reservation, making the name available again (admins only). */
  removeReserved(guid: string): Observable<null> {
    return this.http.delete<null>(apiRoutes.domainName.reserved, { params: { guid } });
  }
}
