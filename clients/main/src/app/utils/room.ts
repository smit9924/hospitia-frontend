import { roomStatusOptions } from '../data/room-options';
import { RoomStatus } from '../types/enums/room';
import { RoomStatusOption } from '../types/interfaces/room';

/** Looks up the label, icon and classes of a status. */
export function getRoomStatusOption(status: RoomStatus): RoomStatusOption {
  return roomStatusOptions.find((option) => option.value === status) ?? roomStatusOptions[0];
}
