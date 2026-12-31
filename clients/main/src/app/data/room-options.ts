import { RoomStatus } from '../types/enums/room';
import { RoomStatusOption } from '../types/interfaces/room';

/** Room statuses in the order offered in the room form and the floor chart. */
export const roomStatusOptions: readonly RoomStatusOption[] = [
  {
    value: RoomStatus.AVAILABLE,
    label: $localize`Available`,
    chipClass: 'status-chip--active',
    icon: 'checkCircle',
    statusClass: 'room-status--available',
  },
  {
    value: RoomStatus.UNDER_MAINTENANCE,
    label: $localize`Under maintenance`,
    chipClass: 'status-chip--warning',
    icon: 'build',
    statusClass: 'room-status--under-maintenance',
  },
  {
    value: RoomStatus.OUT_OF_SERVICE,
    label: $localize`Out of service`,
    chipClass: 'status-chip--inactive',
    icon: 'block',
    statusClass: 'room-status--out-of-service',
  },
];
