import { FormControl, FormGroup } from '@angular/forms';
import { AddressDto, AddressInput } from './common';
import { PaginatedQuery, PaginatedResponse } from './pagination';
import { OrganizationTypeListItem } from './organization-type';
import { OrganizationReference } from './room-amenity';

export type OrganizationSortBy = 'name' | 'createdAt' | 'updatedAt';

export interface OrganizationListItem {
  guid: string;
  name: string;
  organizationTypeName: string;
  ownerDisplayName: string | null;
  addressLine1: string;
  city: string;
  state: string;
  country: string;
  isActive: boolean;
  createdByDisplayName: string | null;
  createdAt: string;
  updatedByDisplayName: string | null;
  updatedAt: string;
}

export type OrganizationListQuery = PaginatedQuery<OrganizationSortBy>;

export type OrganizationListResponse = PaginatedResponse<OrganizationListItem>;

export interface OrganizationMemberSummary {
  guid: string;
  firstName: string | null;
  lastName: string | null;
  username: string;
  email: string;
}

export interface OrganizationCreateAdminRequest {
  guid?: string | null;
  name: string;
  description: string | null;
  organizationTypeGuid: string;
  address: AddressInput;
  ownerUserGuid: string;
  /** Permanent web address label; required on create, ignored on update. */
  subdomain?: string;
  isActive: boolean;
}

export interface OrganizationCreateOwnerRequest {
  guid?: string | null;
  name: string;
  description: string | null;
  organizationTypeGuid: string;
  address: AddressInput;
  /** Permanent web address label; required on create, ignored on update. */
  subdomain?: string;
  isActive: boolean;
}

export interface OrganizationDto {
  guid: string;
  name: string;
  description: string | null;
  isActive: boolean;
  organizationType: OrganizationTypeListItem;
  address: AddressDto;
  owner: OrganizationMemberSummary | null;
  /** Null only for organizations created before web addresses existed. */
  subdomain: string | null;
  websiteUrl: string | null;
  createdBy: OrganizationMemberSummary | null;
  updatedBy: OrganizationMemberSummary | null;
  createdAt: string;
  updatedAt: string;
}

/** An organization the current owner/manager is actively mapped to. */
export interface OrganizationMembershipSummary {
  guid: string;
  name: string;
  organizationTypeName: string;
  city: string | null;
}

export interface OrganizationMembershipListResponse {
  items: OrganizationMembershipSummary[];
}

/** Active organization persisted in local storage, bound to the user who selected it. */
export interface StoredActiveOrganization {
  userGuid: string;
  organization: OrganizationMembershipSummary;
}

/** Outcome of resolving the active organization before a guarded navigation. */
export type ActiveOrganizationResolution =
  | { kind: 'resolved' }
  | { kind: 'redirect'; route: string }
  | { kind: 'blocked' };

export interface OrganizationSelectionDialogData {
  organizations: OrganizationMembershipSummary[];
}

export interface AdminOrganizationSelectionDialogData {
  /** Organization chosen earlier, shown as selected when the dialog opens. */
  selectedOrganization: OrganizationReference | null;
}

/** The organization create / edit form. */
export type OrganizationForm = FormGroup<{
  name: FormControl<string>;
  /** Web address label; only used when creating (it never changes). */
  subdomain: FormControl<string>;
  description: FormControl<string>;
  organizationTypeGuid: FormControl<string>;
  isActive: FormControl<boolean>;
  addressLine1: FormControl<string>;
  addressLine2: FormControl<string>;
  landmark: FormControl<string>;
  city: FormControl<string>;
  state: FormControl<string>;
  country: FormControl<string>;
  postalCode: FormControl<string>;
}>;
