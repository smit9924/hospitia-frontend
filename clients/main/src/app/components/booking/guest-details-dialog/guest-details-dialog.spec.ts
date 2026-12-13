import { TestBed } from '@angular/core/testing';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Gender, IdProofType } from '../../../types/enums/booking';
import { BookingGuestInput } from '../../../types/interfaces/booking';
import { AddressInput } from '../../../types/interfaces/common';
import { GuestDetailsDialog, GuestDetailsDialogData } from './guest-details-dialog';

const address: AddressInput = {
  addressLine1: '12 MG Road',
  addressLine2: null,
  landmark: null,
  city: 'Pune',
  state: 'Maharashtra',
  country: 'India',
  postalCode: 411001,
};

/** `address` as typed in the form: untrimmed, with blank optional fields. */
const typedAddress = {
  addressLine1: ' 12 MG Road ',
  addressLine2: '',
  landmark: '  ',
  city: 'Pune',
  state: 'Maharashtra',
  country: 'India',
  postalCode: '411001',
};

const existingGuest: BookingGuestInput = {
  guid: 'guest-1',
  firstName: 'Asha',
  lastName: 'Rao',
  gender: Gender.FEMALE,
  dateOfBirth: '1990-05-17',
  phone: '+91 98450 12345',
  email: null,
  idProofType: IdProofType.AADHAAR,
  idProofNumber: '123412341234',
  address,
  addressSameAsPrimary: false,
};

describe('GuestDetailsDialog', () => {
  const dialogRef = { close: vi.fn() };
  let component: GuestDetailsDialog;
  let element: HTMLElement;

  const render = async (data: GuestDetailsDialogData) => {
    await TestBed.configureTestingModule({
      imports: [GuestDetailsDialog],
      providers: [
        provideNativeDateAdapter(),
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRef },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(GuestDetailsDialog);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
    await fixture.whenStable();
  };
  const form = () => component['guestForm'];
  const addressForm = () => form().controls.address;
  const submit = () => component['submit']();
  const fillRequired = () =>
    form().patchValue({
      firstName: '  Ravi ',
      lastName: 'Rao',
      gender: Gender.MALE,
      dateOfBirth: new Date(1988, 0, 9),
      address: typedAddress,
    });
  const fillIdProof = () =>
    form().patchValue({ idProofType: IdProofType.PASSPORT, idProofNumber: 'P1234567' });
  const checkbox = () =>
    element.querySelector<HTMLInputElement>('mat-checkbox input[type="checkbox"]');
  const addressFields = () =>
    Array.from(element.querySelectorAll<HTMLInputElement>('[formGroupName="address"] input'));

  const checkInDate = new Date(2027, 5, 10);
  const idProofLabel = () =>
    Array.from(element.querySelectorAll('mat-label'))
      .map((label) => label.textContent?.trim())
      .find((text) => text?.startsWith('ID proof') && text !== 'ID proof number');

  beforeEach(() => vi.clearAllMocks());

  it('requires an ID proof for a secondary guest aged 5 or over', async () => {
    await render({ isPrimary: false, checkInDate });
    fillRequired();

    submit();

    expect(dialogRef.close).not.toHaveBeenCalled();
    expect(form().controls.idProofType.hasError('required')).toBe(true);
    expect(form().controls.idProofNumber.hasError('required')).toBe(true);
    expect(component['isIdProofOptional']()).toBe(false);
  });

  it('requires an ID proof for a child who turns 5 on the check-in date', async () => {
    await render({ isPrimary: false, checkInDate });
    fillRequired();
    form().controls.dateOfBirth.setValue(new Date(2022, 5, 10));

    submit();

    expect(dialogRef.close).not.toHaveBeenCalled();
    expect(form().controls.idProofType.hasError('required')).toBe(true);
  });

  it('makes the ID proof optional for a child under 5 on the check-in date', async () => {
    await render({ isPrimary: false, checkInDate });
    fillRequired();
    form().controls.dateOfBirth.setValue(new Date(2022, 5, 11));
    TestBed.tick();

    submit();

    expect(dialogRef.close).toHaveBeenCalled();
    expect(idProofLabel()).toBe('ID proof (optional)');
  });

  it('requires the ID proof again when the date of birth makes the guest older', async () => {
    await render({ isPrimary: false, checkInDate });
    fillRequired();
    form().controls.dateOfBirth.setValue(new Date(2024, 0, 9));
    form().controls.dateOfBirth.setValue(new Date(2010, 0, 9));
    TestBed.tick();

    submit();

    expect(dialogRef.close).not.toHaveBeenCalled();
    expect(idProofLabel()).toBe('ID proof');
  });

  it('measures the age on today when no check-in date is chosen yet', async () => {
    await render({ isPrimary: false, checkInDate: null });
    fillRequired();
    const today = new Date();
    form().controls.dateOfBirth.setValue(
      new Date(today.getFullYear() - 1, today.getMonth(), today.getDate()),
    );

    expect(component['isIdProofOptional']()).toBe(true);
  });

  it('always requires an ID proof for the primary guest, even a young child', async () => {
    await render({ isPrimary: true, checkInDate });
    fillRequired();
    form().controls.dateOfBirth.setValue(new Date(2024, 0, 9));

    expect(component['isIdProofOptional']()).toBe(false);
    expect(form().controls.idProofType.hasError('required')).toBe(true);
  });

  it('requires phone and ID proof for the primary guest', async () => {
    await render({ isPrimary: true });
    fillRequired();

    submit();

    expect(dialogRef.close).not.toHaveBeenCalled();
    expect(form().controls.phone.hasError('required')).toBe(true);
    expect(form().controls.idProofType.hasError('required')).toBe(true);
    expect(element.querySelector('h2')?.textContent).toContain('Primary guest');
  });

  it('closes with a trimmed guest, an ISO birth date and nulls for empty fields', async () => {
    await render({ isPrimary: false, checkInDate });
    fillRequired();
    // A child under 5 on the check-in date may skip the ID proof.
    form().controls.dateOfBirth.setValue(new Date(2024, 0, 9));

    submit();

    expect(dialogRef.close).toHaveBeenCalledWith({
      firstName: 'Ravi',
      lastName: 'Rao',
      gender: Gender.MALE,
      dateOfBirth: '2024-01-09',
      phone: null,
      email: null,
      idProofType: null,
      idProofNumber: null,
      address,
      addressSameAsPrimary: false,
    });
  });

  it('refuses an ID proof type without a number for a secondary guest', async () => {
    await render({ isPrimary: false });
    fillRequired();
    form().controls.idProofType.setValue(IdProofType.PASSPORT);

    submit();

    expect(dialogRef.close).not.toHaveBeenCalled();
    expect(form().hasError('idProofPair')).toBe(true);
  });

  it('refuses an invalid phone number', async () => {
    await render({ isPrimary: false });
    fillRequired();
    form().controls.phone.setValue('98450-ABC');

    submit();

    expect(dialogRef.close).not.toHaveBeenCalled();
  });

  it('edits a guest keeping its identity', async () => {
    await render({ guest: existingGuest, isPrimary: true });
    form().controls.lastName.setValue('Rao-Kumar');

    submit();

    expect(dialogRef.close).toHaveBeenCalledWith({ ...existingGuest, lastName: 'Rao-Kumar' });
    expect(element.textContent).toContain('Save');
  });

  it('requires the address, city, state, country and postal code', async () => {
    await render({ isPrimary: true });
    fillRequired();
    addressForm().reset();
    addressForm().patchValue({ addressLine1: '   ', city: ' ' });

    submit();
    TestBed.tick();

    expect(dialogRef.close).not.toHaveBeenCalled();
    for (const name of ['Address line 1', 'City', 'State', 'Country', 'Postal code']) {
      expect(element.textContent).toContain(`${name} is required`);
    }
    expect(addressForm().controls.addressLine2.valid).toBe(true);
    expect(addressForm().controls.landmark.valid).toBe(true);
  });

  it.each(['0123', '12345678', 'AB12', ' 411001'])(
    'refuses the postal code "%s"',
    async (postalCode) => {
      await render({ isPrimary: false, checkInDate });
      fillRequired();
      fillIdProof();
      addressForm().controls.postalCode.setValue(postalCode);

      submit();
      TestBed.tick();

      expect(dialogRef.close).not.toHaveBeenCalled();
      expect(element.textContent).toContain(
        'Postal code must be a number of up to 7 digits and cannot start with 0',
      );
    },
  );

  it('offers no "same as primary" option to the primary guest', async () => {
    await render({ isPrimary: true });

    expect(checkbox()).toBeNull();
    expect(addressFields()).toHaveLength(7);
  });

  it("links a new secondary guest to the primary guest's address by default", async () => {
    await render({ isPrimary: false, primaryAddress: address });
    form().patchValue({
      firstName: 'Ravi',
      lastName: 'Rao',
      gender: Gender.MALE,
      dateOfBirth: new Date(1988, 0, 9),
    });
    fillIdProof();

    expect(checkbox()?.checked).toBe(true);
    expect(addressFields()).toHaveLength(0);
    expect(element.querySelector('#address-link-summary')?.textContent).toContain(
      '12 MG Road, Pune, Maharashtra, India 411001',
    );
    expect(checkbox()?.getAttribute('aria-describedby')).toBe('address-link-summary');

    submit();

    expect(dialogRef.close).toHaveBeenCalledWith(
      expect.objectContaining({ address, addressSameAsPrimary: true }),
    );
  });

  it('disables the option until the primary guest is added', async () => {
    await render({ isPrimary: false, primaryAddress: null });

    expect(checkbox()?.disabled).toBe(true);
    expect(checkbox()?.checked).toBe(false);
    expect(element.querySelector('#address-link-hint')?.textContent).toContain(
      'Add the primary guest first',
    );
    expect(addressFields()).toHaveLength(7);
  });

  it('shows empty, required fields when unticked, then keeps the typed address', async () => {
    await render({ isPrimary: false, primaryAddress: address });
    checkbox()!.click();
    TestBed.tick();

    expect(addressFields().map((field) => field.value)).toEqual(Array(7).fill(''));
    expect(element.querySelector('#address-link-summary')).toBeNull();
    fillRequired();
    fillIdProof();
    addressForm().reset();
    submit();
    expect(dialogRef.close).not.toHaveBeenCalled();

    addressForm().setValue({ ...typedAddress, addressLine1: '5 Lake View', city: 'Nashik' });
    submit();

    expect(dialogRef.close).toHaveBeenCalledWith(
      expect.objectContaining({
        address: { ...address, addressLine1: '5 Lake View', city: 'Nashik' },
        addressSameAsPrimary: false,
      }),
    );
  });

  it('discards the typed address when ticked again', async () => {
    await render({ guest: existingGuest, isPrimary: false, primaryAddress: address });
    form().controls.addressSameAsPrimary.setValue(true);
    form().controls.addressSameAsPrimary.setValue(false);

    expect(addressForm().controls.addressLine1.value).toBe('');
  });

  it("keeps an unlinked secondary guest's own address when editing", async () => {
    const ownAddress: AddressInput = {
      ...address,
      addressLine1: '5 Lake View',
      addressLine2: 'College Road',
      landmark: 'Near the lake',
    };
    await render({
      guest: { ...existingGuest, address: ownAddress },
      isPrimary: false,
      primaryAddress: address,
    });

    expect(checkbox()?.checked).toBe(false);
    submit();

    expect(dialogRef.close).toHaveBeenCalledWith({ ...existingGuest, address: ownAddress });
  });

  it("shows a linked guest with the primary guest's current address", async () => {
    const currentAddress = { ...address, addressLine1: '9 New Street', city: 'Mumbai' };
    await render({
      guest: { ...existingGuest, addressSameAsPrimary: true },
      isPrimary: false,
      primaryAddress: currentAddress,
    });

    expect(checkbox()?.checked).toBe(true);
    expect(element.querySelector('#address-link-summary')?.textContent).toContain(
      '9 New Street, Mumbai',
    );
    submit();
    expect(dialogRef.close).toHaveBeenCalledWith(
      expect.objectContaining({ address: currentAddress, addressSameAsPrimary: true }),
    );
  });
});
