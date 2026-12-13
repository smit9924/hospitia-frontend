import { AddressInput } from '../types/interfaces/common';
import { formatAddress } from './address';

const address: AddressInput = {
  addressLine1: 'Flat 12, Rose Apartments',
  addressLine2: 'MG Road',
  landmark: 'Near City Mall',
  city: 'Pune',
  state: 'Maharashtra',
  country: 'India',
  postalCode: 411001,
};

describe('formatAddress', () => {
  it('joins every part on one line', () => {
    expect(formatAddress(address)).toBe(
      'Flat 12, Rose Apartments, MG Road, Near City Mall, Pune, Maharashtra, India 411001',
    );
  });

  it('leaves out the missing optional parts', () => {
    expect(formatAddress({ ...address, addressLine2: null, landmark: null })).toBe(
      'Flat 12, Rose Apartments, Pune, Maharashtra, India 411001',
    );
  });
});
