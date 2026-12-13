import { AddressInput } from '../types/interfaces/common';

/**
 * A postal address on one line, without the missing parts, e.g.
 * "Flat 12, MG Road, Near City Mall, Pune, Maharashtra, India 411001".
 */
export function formatAddress(address: AddressInput): string {
  return [
    address.addressLine1,
    address.addressLine2,
    address.landmark,
    address.city,
    address.state,
    `${address.country} ${address.postalCode}`,
  ]
    .filter((part): part is string => !!part)
    .join(', ');
}
