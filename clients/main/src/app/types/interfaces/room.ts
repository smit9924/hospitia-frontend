import { RoomStatus } from '../enums/room';
import { RoomOccupancy } from './booking';
import { PaginatedQuery, PaginatedResponse } from './pagination';
import { OrganizationReference } from './room-amenity';
import { RoomTypeOption } from './room-type';
import { FormControl, FormGroup } from '@angular/forms';

export type RoomSortBy = 'roomNumber' | 'floor' | 'createdAt' | 'updatedAt';

/** An individual room (e.g. "101") of one organization. */
export interface RoomListItem {
  guid: string;
  roomNumber: string;
  /** -500 to 500; 0 is the ground floor, negative numbers are basements. */
  floor: number;
  status: RoomStatus;
  notes: string | null;
  roomType: RoomTypeOption;
  organization: OrganizationReference;
  createdAt: string;
  updatedAt: string;
}

/** Room fields shared by the create and update requests. */
export interface RoomAttributes {
  roomNumber: string;
  floor: number;
  roomTypeGuid: string;
  status: RoomStatus;
  notes: string | null;
}

export interface RoomCreateRequest extends RoomAttributes {
  /** Required when an admin creates a room; owners and managers send null. */
  organizationGuid: string | null;
}

/** Updates the room identified by `guid`; its organization never changes. */
export interface RoomUpdateRequest extends RoomAttributes {
  guid: string;
}

/** A room as drawn on the dashboard floor chart. */
export interface RoomFloorOverviewItem {
  guid: string;
  roomNumber: string;
  floor: number;
  status: RoomStatus;
  notes: string | null;
  roomType: RoomTypeOption;
  /** The booking holding the room on the requested date, if any. */
  occupancy: RoomOccupancy | null;
}

/** Every active room of the active organization, top floor first. */
export interface RoomFloorOverviewResponse {
  rooms: RoomFloorOverviewItem[];
}

/** Changes only the status of the room identified by `guid`. */
export interface RoomStatusUpdateRequest {
  guid: string;
  status: RoomStatus;
}

export type RoomListQuery = PaginatedQuery<RoomSortBy>;

export type RoomListResponse = PaginatedResponse<RoomListItem>;

/** How a room status is labeled and drawn. */
export interface RoomStatusOption {
  value: RoomStatus;
  label: string;
  /** Global status chip modifier (see styles/_utils.scss). */
  chipClass: string;
  /** Registered svg icon shown with the status (see data/icon-list.ts). */
  icon: string;
  /** Status color class (`room-status--*` in styles/_utils.scss) for tiles, legend and dialog. */
  statusClass: string;
}

export type RoomForm = FormGroup<{
  organization: FormControl<OrganizationReference | null>;
  roomNumber: FormControl<string>;
  floor: FormControl<number | null>;
  roomTypeGuid: FormControl<string | null>;
  status: FormControl<RoomStatus>;
  notes: FormControl<string>;
}>;

/** One building floor of the chart with its (filtered) rooms. */
export interface RoomFloorRow {
  floor: number;
  label: string;
  rooms: RoomFloorOverviewItem[];
  availableCount: number;
  /** True for the first basement row below above-ground rows (draws the ground line). */
  startsBelowGround: boolean;
}

/** Count tile for one status (or the total). */
export interface RoomStatusCount {
  label: string;
  icon: string;
  count: number;
  /** Share of the shown rooms, 0-100, rounded. */
  percent: number;
  statusClass: string;
}

/** Data passed to the room status dialog. */
export interface RoomStatusDialogData {
  room: RoomFloorOverviewItem;
}

/**
 * `short` gives the listing label ("B5"); `description` explains it ("basement 5");
 * `name` names it on its own, e.g. next to a room number ("Floor 2", "Ground", "B1").
 */
export type FloorLabelStyle = 'short' | 'description' | 'name';
