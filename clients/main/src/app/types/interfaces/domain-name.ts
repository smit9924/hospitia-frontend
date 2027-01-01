import { PaginatedQuery, PaginatedResponse } from './pagination';

/** The organization a domain name is assigned to. */
export interface DomainNameOrganization {
  guid: string;
  name: string;
}

/** A row of the admin domain-name listing. Reserved names have no organization. */
export interface DomainNameListItem {
  guid: string;
  name: string;
  isReserved: boolean;
  organization: DomainNameOrganization | null;
}

export type DomainNameSortBy = 'name' | 'createdAt';

export interface DomainNameListQuery extends PaginatedQuery<DomainNameSortBy> {
  isReserved?: boolean;
}

export type DomainNameListResponse = PaginatedResponse<DomainNameListItem>;

/** Body of the "reserve a name" request. */
export interface ReservedDomainNameCreateRequest {
  name: string;
}

export interface DomainNameResponse {
  guid: string;
  name: string;
  isReserved: boolean;
}

/** Why a subdomain can't be used, as the availability check reports it. */
export type DomainNameUnavailableReason = 'invalid' | 'taken' | 'reserved';

/** Which names the listing shows. */
export type DomainNameFilter = 'all' | 'reserved' | 'assigned';
