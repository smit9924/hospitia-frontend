import { UserType } from '../enums/auth';
import { FormControl, FormGroup } from '@angular/forms';
import { OrganizationListItem } from './organization';

export interface UserProfileDto {
  email: string;
  username: string;
  role: UserType;
  guid: string;
  firstName: string | null;
  lastName: string | null;
  isEmailVerified: boolean;
}

export interface UserProfileUpdate {
  username: string;
  firstName: string;
  lastName: string;
}

export interface UserUpdateRequest extends UserProfileUpdate {
  guid: string;
}

export interface UsernameAvailabilityReq {
  username: string;
}

export interface UserSignup {
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  password: string;
}

export interface UserCreateRequest {
  firstName: string;
  lastName: string;
  email: string;
  username: string;
}

export interface ManagerCreateRequest extends UserCreateRequest {
  organizationGuid: string;
}

export interface ChangePasswordReq {
  currentPassword: string;
  newPassword: string;
}

export interface VerifyEmailOtpReq {
  otp: string;
  refreshToken?: string;
}

export type UserListSortBy = 'firstName' | 'lastName' | 'username' | 'email';

export type UserListSortDirection = 'asc' | 'desc';

export interface UserListQuery {
  searchTerm?: string;
  pageSize: number;
  sortBy: UserListSortBy;
  sortDirection: UserListSortDirection;
  pageNumber: number;
}

export interface UserListItem {
  guid: string;
  firstName: string | null;
  lastName: string | null;
  username: string;
  email: string;
}

export interface UserListResponse {
  items: UserListItem[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}

export type AdminForm = FormGroup<{
  firstName: FormControl<string>;
  lastName: FormControl<string>;
  username: FormControl<string>;
  email: FormControl<string>;
}>;

export type CustomerForm = FormGroup<{
  firstName: FormControl<string>;
  lastName: FormControl<string>;
  username: FormControl<string>;
  email: FormControl<string>;
}>;

/** Text typed into the organization search, or the organization picked from it. */
export type OrganizationFieldValue = OrganizationListItem | string | null;

export type ManagerForm = FormGroup<{
  firstName: FormControl<string>;
  lastName: FormControl<string>;
  username: FormControl<string>;
  email: FormControl<string>;
  organization: FormControl<OrganizationFieldValue>;
}>;

export type OwnerForm = FormGroup<{
  firstName: FormControl<string>;
  lastName: FormControl<string>;
  username: FormControl<string>;
  email: FormControl<string>;
}>;
