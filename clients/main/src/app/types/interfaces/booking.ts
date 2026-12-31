import { UserType } from '../enums/auth';
import { BookingAction, BookingStatus, Gender, IdProofType } from '../enums/booking';
import { GuestMediaType } from '../enums/media';
import { AddressInput, ContactNumber, ContactNumberRequest } from './common';
import { CurrencyUnitOption } from './currency-unit';
import { PaginatedResponse } from './pagination';
import { OrganizationReference } from './room-amenity';
import { Params } from '@angular/router';
import { FormControl, FormGroup } from '@angular/forms';
import { CountryReference } from './country';

/** Public reference to a user (e.g. who booked or checked in). */
export interface UserReference {
  guid: string;
  firstName: string | null;
  lastName: string | null;
}

/** The booked room's type and the number of guests it fits. */
export interface BookingRoomTypeReference {
  guid: string;
  name: string;
  capacity: number;
}

/** The booked room. */
export interface BookingRoomReference {
  guid: string;
  roomNumber: string;
  floor: number;
  roomType: BookingRoomTypeReference;
}

/** Guest fields entered in the guest dialog and sent on save. */
export interface BookingGuestInput {
  /** Identifies an existing guest of the booking being edited; absent for a new guest. */
  guid?: string;
  firstName: string;
  lastName: string;
  gender: Gender;
  /** ISO date, e.g. "1990-05-17". */
  dateOfBirth: string;
  contactNumber: ContactNumber | null;
  email: string | null;
  idProofType: IdProofType | null;
  idProofNumber: string | null;
  /** Required for every guest; for a linked guest, a copy of the primary guest's address. */
  address: AddressInput;
  /** A secondary guest that uses the primary guest's address; the backend stores one shared address. */
  addressSameAsPrimary: boolean;
}

/**
 * A guest's current photo or ID image. The file is read through the media
 * content endpoint by `guid`; there is never a URL.
 */
export interface GuestMedia {
  guid: string;
  mediaType: GuestMediaType;
  originalFileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: string;
  uploadedBy: UserReference | null;
}

/** A saved guest; `idProofNumber` is masked except in the booking details. */
export interface BookingGuest extends BookingGuestInput {
  guid: string;
  /** Current photo and ID images; filled in the booking details only. */
  media?: GuestMedia[];
}

/** The primary guest as shown in the listing (ID number masked). */
export interface BookingPrimaryGuestSummary {
  guid: string;
  firstName: string;
  lastName: string;
  contactNumber: ContactNumber | null;
  idProofType: IdProofType | null;
  idProofNumber: string | null;
}

/** Fields shared by the listing row and the details. Dates are ISO dates; amounts decimal strings. */
export interface BookingSummary {
  guid: string;
  reference: string;
  status: BookingStatus;
  organization: OrganizationReference;
  room: BookingRoomReference;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  guestCount: number;
  costPerNight: string;
  totalAmount: string;
  currency: CurrencyUnitOption;
  bookedBy: UserReference;
  bookedByRole: UserType;
  createdAt: string;
  allowedActions: BookingAction[];
}

export interface BookingListItem extends BookingSummary {
  primaryGuest: BookingPrimaryGuestSummary | null;
}

/** A booking with its guests (full ID numbers) and status history. */
export interface BookingDetail extends BookingSummary {
  notes: string | null;
  updatedAt: string;
  checkedInAt: string | null;
  checkedInBy: UserReference | null;
  checkedOutAt: string | null;
  checkedOutBy: UserReference | null;
  cancelledAt: string | null;
  cancelledBy: UserReference | null;
  cancellationReason: string | null;
  primaryGuest: BookingGuest | null;
  secondaryGuests: BookingGuest[];
}

/** A guest as sent on save: the contact number names its country by GUID. */
export interface BookingGuestRequest extends Omit<BookingGuestInput, 'contactNumber'> {
  contactNumber: ContactNumberRequest | null;
}

/** Stay fields shared by the create and update requests. */
export interface BookingStayRequest {
  roomGuid: string;
  checkInDate: string;
  checkOutDate: string;
  notes: string | null;
  primaryGuest: BookingGuestRequest;
  secondaryGuests: BookingGuestRequest[];
}

export interface BookingCreateRequest extends BookingStayRequest {
  /** Required when an admin books; owners and managers send null. */
  organizationGuid: string | null;
  /** Saves a stay that has already ended directly as checked out. */
  recordAsCompletedStay: boolean;
}

/** Updates the booking identified by `guid` with its complete guest list. */
export interface BookingUpdateRequest extends BookingStayRequest {
  guid: string;
}

export interface BookingCancelRequest {
  guid: string;
  reason: string | null;
}

export type BookingSortBy = 'checkInDate' | 'createdAt';

/** Listing search, filters and pagination. Dates are ISO dates; the range is inclusive. */
export interface BookingListQuery {
  searchTerm: string;
  statuses: BookingStatus[];
  fromDate: string | null;
  toDate: string | null;
  pageSize: number;
  pageNumber: number;
  sortBy: BookingSortBy;
  sortDirection: 'asc' | 'desc';
}

export type BookingListResponse = PaginatedResponse<BookingListItem>;

export interface AvailableRoomsQuery {
  /** Admins only; owners and managers search their active organization. */
  organizationGuid: string | null;
  checkInDate: string;
  checkOutDate: string;
  /** The booking being edited, so its own room is offered too. */
  excludeBookingGuid: string | null;
}

/** A room free for the requested stay, with what the form needs to price it. */
export interface AvailableRoom {
  guid: string;
  roomNumber: string;
  floor: number;
  roomType: BookingRoomTypeReference & { costPerNight: string };
  currency: CurrencyUnitOption;
}

/** Today's activity of the active organization. */
export interface BookingTodaySummary {
  arrivals: number;
  departures: number;
  inHouse: number;
}

/** The booking holding a room on the dashboard's date. */
export interface RoomOccupancy {
  bookingGuid: string;
  reference: string;
  status: BookingStatus;
  primaryGuestName: string | null;
  checkInDate: string;
  checkOutDate: string;
  isArriving: boolean;
  isDeparting: boolean;
}

/** An uploaded file to link to a guest as their photo, ID front or ID back. */
export interface GuestMediaInput {
  guestGuid: string;
  mediaType: GuestMediaType;
  mediaGuid: string;
}

/** Checks in the booking identified by `guid` with the guests' photos and ID images. */
export interface BookingCheckInRequest {
  guid: string;
  media: GuestMediaInput[];
}

/** Replaces (or adds) a guest's photo, ID front or ID back while the booking is checked in. */
export interface GuestMediaReplaceRequest extends GuestMediaInput {
  /** The booking's GUID. */
  guid: string;
}

/** How a booking status is labeled and drawn. */
export interface BookingStatusOption {
  value: BookingStatus;
  label: string;
  /** Global status chip modifier (see styles/_utils.scss). */
  chipClass: string;
}

/** Data passed to the cancel booking dialog. */
export interface BookingCancelDialogData {
  reference: string;
}

/** Result of the cancel booking dialog when the user confirms. */
export interface BookingCancelDialogResult {
  reason: string | null;
}

/** One step of the booking's history, e.g. "Checked in by Asha Rao". */
export interface BookingTimelineEntry {
  label: string;
  at: string;
  by: string | null;
  note?: string | null;
}

/** One "today" tile: a count and the listing filters that show those bookings. */
export interface BookingTodayTile {
  label: string;
  description: string;
  icon: string;
  count: number;
  queryParams: Params;
}

export type StayForm = FormGroup<{
  organization: FormControl<OrganizationReference | null>;
  checkInDate: FormControl<Date | null>;
  checkOutDate: FormControl<Date | null>;
  roomGuid: FormControl<string | null>;
  notes: FormControl<string>;
  recordAsCompletedStay: FormControl<boolean>;
}>;

/** Data passed to the guest dialog. */
export interface GuestDetailsDialogData {
  /** The guest to edit; absent when adding a guest. */
  guest?: BookingGuestInput;
  /**
   * The primary guest also needs a phone number and always an ID proof.
   * Secondary guests need an ID proof unless they are under 5 on the check-in date.
   */
  isPrimary: boolean;
  /** The booking's check-in date; the age for the ID proof rule is measured on it (today when null). */
  checkInDate?: Date | null;
  /**
   * The primary guest's address, offered to secondary guests through
   * "Address same as primary guest"; null when no primary guest is added yet.
   */
  primaryAddress?: AddressInput | null;
}

export type GuestAddressForm = FormGroup<{
  addressLine1: FormControl<string>;
  addressLine2: FormControl<string>;
  landmark: FormControl<string>;
  city: FormControl<string>;
  state: FormControl<string>;
  country: FormControl<string>;
  postalCode: FormControl<string>;
}>;

export type GuestForm = FormGroup<{
  firstName: FormControl<string>;
  lastName: FormControl<string>;
  gender: FormControl<Gender | null>;
  dateOfBirth: FormControl<Date | null>;
  country: FormControl<CountryReference | null>;
  phone: FormControl<string>;
  email: FormControl<string>;
  idProofType: FormControl<IdProofType | null>;
  idProofNumber: FormControl<string>;
  address: GuestAddressForm;
  addressSameAsPrimary: FormControl<boolean>;
}>;

/** The booking fields the lifecycle actions need. */
export interface BookingActionTarget {
  guid: string;
  reference: string;
  checkOutDate: string;
}

/**
 * Outcome of a lifecycle action: the updated booking, or `null` when it
 * failed (the booking may have changed elsewhere, so callers reload it).
 * Nothing is emitted when the user dismisses the confirmation.
 */
export type BookingActionResult = BookingDetail | null;
