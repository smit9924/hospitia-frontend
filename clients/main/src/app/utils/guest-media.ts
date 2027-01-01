import { guestMediaTypeOptions } from '../data/media-options';
import { GuestMediaType } from '../types/enums/media';
import { GuestMediaTypeOption } from '../types/interfaces/media';

/** How a guest media slot is labeled, stored and captured. */
export function getGuestMediaTypeOption(value: GuestMediaType): GuestMediaTypeOption {
  return guestMediaTypeOptions.find((option) => option.value === value) ?? guestMediaTypeOptions[0];
}
