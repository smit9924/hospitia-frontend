import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiRoutes } from '../../data/api-routes';
import { SkipLoading } from '../../interceptors/loader/loader-interceptor';
import {
  WebsiteAssetUploadResponse,
  WebsiteCreateRequest,
  WebsiteDraft,
  WebsiteDraftSaveRequest,
  WebsiteDraftSaveResponse,
  WebsiteListQuery,
  WebsiteListResponse,
  WebsiteLiveData,
  WebsiteOverview,
  WebsiteVersion,
} from '../../types/interfaces/website';

/**
 * HTTP client for an organization's website: overview, draft, publishing,
 * versions, images and live data.
 *
 * Owners and managers always act on their active organization (sent by the
 * active-organization interceptor). Admins pass the organization's GUID as
 * `organizationGuid`; for members it is ignored by the API.
 */
@Injectable({
  providedIn: 'root',
})
export class Website {
  private readonly http = inject(HttpClient);

  /** Organizations with their web address and website state (admins only). */
  listForAdmin(query: WebsiteListQuery): Observable<WebsiteListResponse> {
    return this.http.get<WebsiteListResponse>(apiRoutes.website.listAdmin, {
      params: {
        pageSize: query.pageSize,
        sortBy: query.sortBy,
        sortDirection: query.sortDirection,
        pageNumber: query.pageNumber,
        searchTerm: query.searchTerm ?? '',
      },
    });
  }

  getOverview(organizationGuid: string | null): Observable<WebsiteOverview> {
    return this.http.get<WebsiteOverview>(apiRoutes.website.root, {
      params: this.scopeParams(organizationGuid),
    });
  }

  create(
    organizationGuid: string | null,
    request: WebsiteCreateRequest,
  ): Observable<WebsiteOverview> {
    return this.http.post<WebsiteOverview>(apiRoutes.website.root, request, {
      params: this.scopeParams(organizationGuid),
    });
  }

  getDraft(organizationGuid: string | null): Observable<WebsiteDraft> {
    return this.http.get<WebsiteDraft>(apiRoutes.website.draft, {
      params: this.scopeParams(organizationGuid),
    });
  }

  /** Saves the draft; the editor shows its own saving state, so no full-screen loader. */
  saveDraft(
    organizationGuid: string | null,
    request: WebsiteDraftSaveRequest,
  ): Observable<WebsiteDraftSaveResponse> {
    return this.http.put<WebsiteDraftSaveResponse>(apiRoutes.website.draft, request, {
      params: this.scopeParams(organizationGuid),
      context: new HttpContext().set(SkipLoading, true),
    });
  }

  publish(organizationGuid: string | null): Observable<WebsiteOverview> {
    return this.http.post<WebsiteOverview>(apiRoutes.website.publish, null, {
      params: this.scopeParams(organizationGuid),
    });
  }

  getVersion(organizationGuid: string | null, versionGuid: string): Observable<WebsiteVersion> {
    return this.http.get<WebsiteVersion>(apiRoutes.website.version, {
      params: this.scopeParams(organizationGuid).set('guid', versionGuid),
    });
  }

  restoreToDraft(
    organizationGuid: string | null,
    versionGuid: string,
  ): Observable<WebsiteDraftSaveResponse> {
    return this.http.post<WebsiteDraftSaveResponse>(
      apiRoutes.website.restore,
      { guid: versionGuid },
      { params: this.scopeParams(organizationGuid) },
    );
  }

  /** Uploads an image for the website; resolves to its public link. */
  uploadAsset(organizationGuid: string | null, file: File): Observable<WebsiteAssetUploadResponse> {
    const body = new FormData();
    body.append('file', file, file.name);
    return this.http.post<WebsiteAssetUploadResponse>(apiRoutes.website.assetUpload, body, {
      params: this.scopeParams(organizationGuid),
    });
  }

  /** Current data for the live blocks, as visitors will see it. */
  getLiveData(organizationGuid: string | null): Observable<WebsiteLiveData> {
    return this.http.get<WebsiteLiveData>(apiRoutes.website.liveData, {
      params: this.scopeParams(organizationGuid),
    });
  }

  private scopeParams(organizationGuid: string | null): HttpParams {
    const params = new HttpParams();
    return organizationGuid ? params.set('organizationGuid', organizationGuid) : params;
  }
}
