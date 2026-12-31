import { PaginatedQuery, PaginatedResponse } from './pagination';
import { FormControl, FormGroup } from '@angular/forms';

export type OrganizationTypeSortBy = 'name' | 'createdAt' | 'updatedAt';

export interface OrganizationTypeListItem {
  guid: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationTypeUpsertRequest {
  guid?: string | null;
  name: string;
  description: string | null;
}

export type OrganizationTypeListQuery = PaginatedQuery<OrganizationTypeSortBy>;

export type OrganizationTypeListResponse = PaginatedResponse<OrganizationTypeListItem>;

export type OrganizationTypeForm = FormGroup<{
  name: FormControl<string>;
  description: FormControl<string>;
}>;
