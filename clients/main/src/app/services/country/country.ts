import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiRoutes } from '../../data/api-routes';
import {
  CountryDetail,
  CountryListItem,
  CountryListQuery,
  CountryListResponse,
  CountryOption,
  CountryCreateRequest,
  CountryUpdateRequest,
} from '../../types/interfaces/country';

/** Calls the booking service's country APIs. */
@Injectable({
  providedIn: 'root',
})
export class Country {
  private readonly http = inject(HttpClient);

  getCountry(guid: string): Observable<CountryDetail> {
    return this.http.get<CountryDetail>(apiRoutes.country.get, { params: { guid } });
  }

  list(query: CountryListQuery): Observable<CountryListResponse> {
    return this.http.get<CountryListResponse>(apiRoutes.country.list, {
      params: {
        pageSize: query.pageSize,
        sortBy: query.sortBy,
        sortDirection: query.sortDirection,
        pageNumber: query.pageNumber,
        searchTerm: query.searchTerm ?? '',
      },
    });
  }

  /** Every active country, ordered by name, for country code drop-downs. */
  listOptions(): Observable<CountryOption[]> {
    return this.http.get<CountryOption[]>(apiRoutes.country.options);
  }

  create(payload: CountryCreateRequest): Observable<CountryListItem> {
    return this.http.post<CountryListItem>(apiRoutes.country.create, payload);
  }

  /** Updates the country identified by `payload.guid`. */
  update(payload: CountryUpdateRequest): Observable<CountryListItem> {
    return this.http.put<CountryListItem>(apiRoutes.country.update, payload);
  }

  delete(guid: string): Observable<void> {
    return this.http.delete<void>(apiRoutes.country.delete, { params: { guid } });
  }
}
