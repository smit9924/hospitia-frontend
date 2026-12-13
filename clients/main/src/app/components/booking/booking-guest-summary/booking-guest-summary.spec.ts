import { TestBed } from '@angular/core/testing';
import { Gender, IdProofType } from '../../../types/enums/booking';
import { BookingGuestInput } from '../../../types/interfaces/booking';
import { AddressInput } from '../../../types/interfaces/common';
import { ageOn, todayIsoDate } from '../../../utils/iso-date';
import { BookingGuestSummary } from './booking-guest-summary';

const address: AddressInput = {
  addressLine1: '12 MG Road',
  addressLine2: null,
  landmark: null,
  city: 'Pune',
  state: 'Maharashtra',
  country: 'India',
  postalCode: 411001,
};

const guest: BookingGuestInput = {
  firstName: 'Asha',
  lastName: 'Rao',
  gender: Gender.FEMALE,
  dateOfBirth: '1990-05-17',
  contactNumber: {
    guid: 'number-1',
    number: '9845012345',
    country: { guid: 'country-in', isoCode: 'IN', name: 'India', dialCode: '91' },
  },
  email: 'asha@example.org',
  idProofType: IdProofType.AADHAAR,
  idProofNumber: '••••••••1234',
  address,
  addressSameAsPrimary: false,
};

describe('BookingGuestSummary', () => {
  const render = async (isPrimary: boolean) => {
    await TestBed.configureTestingModule({ imports: [BookingGuestSummary] }).compileComponents();
    const fixture = TestBed.createComponent(BookingGuestSummary);
    fixture.componentRef.setInput('guest', guest);
    fixture.componentRef.setInput('isPrimary', isPrimary);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  };

  it('shows the name, details, ID proof as given and address', async () => {
    const element = await render(false);
    const age = ageOn(guest.dateOfBirth, todayIsoDate());

    expect(element.textContent).toContain('Asha Rao');
    expect(element.textContent).toContain(
      `Female · ${age} years · +91 9845012345 · asha@example.org`,
    );
    expect(element.textContent).toContain('Aadhaar ••••••••1234');
    expect(element.textContent).toContain('12 MG Road, Pune, Maharashtra, India 411001');
    expect(element.textContent).not.toContain('Primary');
  });

  it('marks the primary guest', async () => {
    const element = await render(true);

    expect(element.querySelector('.status-chip')?.textContent).toContain('Primary');
  });

  it("notes a linked guest's address", async () => {
    await TestBed.configureTestingModule({ imports: [BookingGuestSummary] }).compileComponents();
    const fixture = TestBed.createComponent(BookingGuestSummary);
    fixture.componentRef.setInput('guest', { ...guest, addressSameAsPrimary: true });
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      '12 MG Road, Pune, Maharashtra, India 411001 · Same as primary guest',
    );
  });
});
