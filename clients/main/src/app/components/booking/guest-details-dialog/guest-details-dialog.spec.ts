import { TestBed } from '@angular/core/testing';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Gender, IdProofType } from '../../../types/enums/booking';
import { BookingGuestInput } from '../../../types/interfaces/booking';
import { GuestDetailsDialog, GuestDetailsDialogData } from './guest-details-dialog';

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
  address: '12 MG Road, Pune',
  addressSameAsPrimary: false,
  nationality: 'Indian',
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
  const submit = () => component['submit']();
  const fillRequired = () =>
    form().patchValue({
      firstName: '  Ravi ',
      lastName: 'Rao',
      gender: Gender.MALE,
      dateOfBirth: new Date(1988, 0, 9),
      address: ' 12 MG Road, Pune ',
    });
  const fillIdProof = () =>
    form().patchValue({ idProofType: IdProofType.PASSPORT, idProofNumber: 'P1234567' });
  const checkbox = () =>
    element.querySelector<HTMLInputElement>('mat-checkbox input[type="checkbox"]');
  const addressField = () => element.querySelector<HTMLTextAreaElement>('textarea')!;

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
      address: '12 MG Road, Pune',
      addressSameAsPrimary: false,
      nationality: null,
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

  it('requires an address', async () => {
    await render({ isPrimary: true });
    fillRequired();
    form().controls.address.setValue('   ');

    submit();

    expect(dialogRef.close).not.toHaveBeenCalled();
    expect(form().controls.address.hasError('pattern')).toBe(true);
  });

  it('offers no "same as primary" option to the primary guest', async () => {
    await render({ isPrimary: true });

    expect(checkbox()).toBeNull();
    expect(addressField().readOnly).toBe(false);
  });

  it("links a new secondary guest to the primary guest's address by default", async () => {
    await render({ isPrimary: false, primaryAddress: '12 MG Road, Pune' });
    fillRequired();
    fillIdProof();
    form().controls.address.setValue('12 MG Road, Pune');

    expect(checkbox()?.checked).toBe(true);
    expect(addressField().readOnly).toBe(true);
    expect(element.textContent).toContain("Uses the primary guest's address");

    submit();

    expect(dialogRef.close).toHaveBeenCalledWith(
      expect.objectContaining({ address: '12 MG Road, Pune', addressSameAsPrimary: true }),
    );
  });

  it('disables the option until the primary guest is added', async () => {
    await render({ isPrimary: false, primaryAddress: null });

    expect(checkbox()?.disabled).toBe(true);
    expect(checkbox()?.checked).toBe(false);
    expect(element.querySelector('#address-link-hint')?.textContent).toContain(
      'Add the primary guest first',
    );
    expect(addressField().readOnly).toBe(false);
  });

  it('clears and requires the address when unticked, then keeps the typed one', async () => {
    await render({ isPrimary: false, primaryAddress: '12 MG Road, Pune' });
    fillRequired();
    fillIdProof();
    form().controls.addressSameAsPrimary.setValue(false);

    expect(form().controls.address.value).toBe('');
    submit();
    expect(dialogRef.close).not.toHaveBeenCalled();

    form().controls.address.setValue('5 Lake View, Nashik');
    submit();

    expect(dialogRef.close).toHaveBeenCalledWith(
      expect.objectContaining({ address: '5 Lake View, Nashik', addressSameAsPrimary: false }),
    );
  });

  it("shows a linked guest with the primary guest's current address", async () => {
    await render({
      guest: { ...existingGuest, address: 'old text', addressSameAsPrimary: true },
      isPrimary: false,
      primaryAddress: '9 New Street, Mumbai',
    });

    expect(checkbox()?.checked).toBe(true);
    expect(form().controls.address.value).toBe('9 New Street, Mumbai');
  });
});
