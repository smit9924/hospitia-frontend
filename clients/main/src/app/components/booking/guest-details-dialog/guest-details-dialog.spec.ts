import {
  ComponentFixture,
  DeferBlockBehavior,
  DeferBlockState,
  TestBed,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MatAutocompleteTrigger } from '@angular/material/autocomplete';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Observable, of, throwError } from 'rxjs';
import { Gender, IdProofType } from '../../../types/enums/booking';
import { BookingGuestInput } from '../../../types/interfaces/booking';
import { AddressInput } from '../../../types/interfaces/common';
import { CountryOption } from '../../../types/interfaces/country';
import { Country } from '../../../services/country/country';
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
  contactNumber: {
    guid: 'number-1',
    number: '9845012345',
    country: { guid: 'country-in', isoCode: 'IN', name: 'India', dialCode: '91' },
  },
  email: null,
  idProofType: IdProofType.AADHAAR,
  idProofNumber: '123412341234',
  address,
  addressSameAsPrimary: false,
};

const countryOption = (
  isoCode: string,
  name: string,
  dialCode: string,
  min: number,
  max = min,
): CountryOption => ({
  guid: `country-${isoCode.toLowerCase()}`,
  isoCode,
  name,
  dialCode,
  contactNumberMinDigits: min,
  contactNumberMaxDigits: max,
});
const india = countryOption('IN', 'India', '91', 10);
const unitedStates = countryOption('US', 'United States', '1', 10);
const singapore = countryOption('SG', 'Singapore', '65', 8);
const indonesia = countryOption('ID', 'Indonesia', '62', 7, 12);
const countryList = [india, indonesia, singapore, unitedStates];

describe('GuestDetailsDialog', () => {
  const dialogRef = { close: vi.fn() };
  const countryService = { listOptions: vi.fn<() => Observable<CountryOption[]>>() };
  let fixture: ComponentFixture<GuestDetailsDialog>;
  let component: GuestDetailsDialog;
  let element: HTMLElement;

  const render = async (data: GuestDetailsDialogData) => {
    await TestBed.configureTestingModule({
      // The option flags wait for IntersectionObserver, which jsdom doesn't have.
      deferBlockBehavior: DeferBlockBehavior.Manual,
      imports: [GuestDetailsDialog],
      providers: [
        provideNativeDateAdapter(),
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: Country, useValue: countryService },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(GuestDetailsDialog);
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

  const enterPhone = (phone: string, country?: CountryOption) => {
    if (country) {
      form().controls.country.setValue(country);
    }
    form().controls.phone.setValue(phone);
  };
  /** A complete secondary guest, so only the phone decides whether the dialog closes. */
  const fillSecondary = () => {
    fillRequired();
    fillIdProof();
  };
  const closedContactNumber = () =>
    (dialogRef.close.mock.lastCall?.[0] as BookingGuestInput).contactNumber;

  beforeEach(() => {
    vi.clearAllMocks();
    countryService.listOptions.mockReturnValue(of(countryList));
  });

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
      contactNumber: null,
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

  it.each(['984501234', '98450123456'])('refuses %s for a 10-digit country', async (phone) => {
    await render({ isPrimary: false });
    fillSecondary();
    enterPhone(phone);

    submit();
    TestBed.tick();

    expect(dialogRef.close).not.toHaveBeenCalled();
    expect(element.textContent).toContain('Enter a 10-digit number for India');
  });

  it('accepts a 10-digit US number, and refuses it with the dial code typed in', async () => {
    await render({ isPrimary: false });
    fillSecondary();
    enterPhone('12025550123', unitedStates);
    submit();
    expect(dialogRef.close).not.toHaveBeenCalled();

    enterPhone('2025550123');
    submit();

    expect(closedContactNumber()).toEqual({
      number: '2025550123',
      country: { guid: 'country-us', isoCode: 'US', name: 'United States', dialCode: '1' },
    });
  });

  it.each(['98450 12345', '(98450)-12345'])('removes the separators of "%s"', async (phone) => {
    await render({ isPrimary: false });
    fillSecondary();
    enterPhone(phone);

    submit();

    expect(closedContactNumber()?.number).toBe('9845012345');
  });

  it.each(['+91 98450 12345', '98450-ABC'])('refuses other characters in "%s"', async (phone) => {
    await render({ isPrimary: false });
    fillSecondary();
    enterPhone(phone);

    submit();
    TestBed.tick();

    expect(dialogRef.close).not.toHaveBeenCalled();
    expect(element.textContent).toContain('Enter digits only, without the country code');
  });

  it('checks the number again as soon as the country changes', async () => {
    await render({ isPrimary: false });
    enterPhone('9845012345');
    TestBed.tick();
    expect(form().controls.phone.valid).toBe(true);

    form().controls.country.setValue(singapore);
    TestBed.tick();

    expect(form().controls.phone.value).toBe('9845012345');
    expect(element.textContent).toContain('Enter an 8-digit number for Singapore');
  });

  it('accepts and names a range for countries with varying lengths', async () => {
    await render({ isPrimary: false });
    enterPhone('123456', indonesia);
    form().controls.phone.markAsTouched();
    TestBed.tick();
    expect(element.textContent).toContain('Enter 7 to 12 digits for Indonesia');

    enterPhone('1234567');
    expect(form().controls.phone.valid).toBe(true);
  });

  it('loads the flag of a country option only once it is visible', async () => {
    await render({ isPrimary: false });
    fixture.debugElement
      .query(By.directive(MatAutocompleteTrigger))
      .injector.get(MatAutocompleteTrigger)
      .openPanel();
    await fixture.whenStable();
    const optionFlags = () =>
      Array.from(document.querySelectorAll('mat-option mat-icon[data-mat-icon-name]')).map((icon) =>
        icon.getAttribute('data-mat-icon-name'),
      );
    expect(document.querySelectorAll('mat-option').length).toBe(countryList.length);
    expect(optionFlags()).toEqual([]);

    const [firstFlag] = await fixture.getDeferBlocks();
    await firstFlag.render(DeferBlockState.Complete);

    expect(optionFlags()).toEqual(['in_4_3']);
  });

  it('preselects India and saves no contact number while the phone is blank', async () => {
    await render({ isPrimary: false });
    expect(form().controls.country.value).toEqual(india);
    expect(element.querySelector('mat-icon[matPrefix]')?.getAttribute('data-mat-icon-name')).toBe(
      'in_4_3',
    );
    fillSecondary();

    submit();

    expect(closedContactNumber()).toBeNull();
  });

  it('preselects nothing when India is not in the list, and then requires a country', async () => {
    countryService.listOptions.mockReturnValue(of([singapore]));
    await render({ isPrimary: false });
    expect(form().controls.country.value).toBeNull();
    fillSecondary();
    enterPhone('81234567');

    submit();
    TestBed.tick();

    expect(dialogRef.close).not.toHaveBeenCalled();
    expect(element.textContent).toContain('Select a country code');
  });

  it.each([
    ['united', ['United States']],
    ['US', ['United States']],
    ['+1', ['United States']],
    ['62', ['Indonesia']],
    ['', ['India', 'Indonesia', 'Singapore', 'United States']],
  ])('finds countries by "%s"', async (term, names) => {
    await render({ isPrimary: false });
    component['countrySearch'].set(term);

    expect(component['countryOptions']().map((country) => country.name)).toEqual(names);
  });

  it('filters the open list while typing and shows every country again once closed', async () => {
    await render({ isPrimary: false });
    const trigger = fixture.debugElement
      .query(By.directive(MatAutocompleteTrigger))
      .injector.get(MatAutocompleteTrigger);
    const input = element.querySelector<HTMLInputElement>('input[formControlName="country"]')!;
    const optionTexts = () =>
      Array.from(document.querySelectorAll('mat-option')).map((option) =>
        option.textContent?.trim(),
      );
    input.focus();
    input.value = 'sing';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(optionTexts()).toEqual(['Singapore (+65)']);

    trigger.closePanel();
    await fixture.whenStable();
    expect(component['countryOptions']()).toHaveLength(4);
  });

  it('shows at once that a saved number no longer fits its country, and refuses it', async () => {
    countryService.listOptions.mockReturnValue(of([countryOption('IN', 'India', '91', 11)]));
    await render({ guest: existingGuest, isPrimary: true });
    expect(element.querySelector('mat-error')?.textContent).toContain('11-digit number for India');

    submit();
    expect(dialogRef.close).not.toHaveBeenCalled();

    enterPhone('98450123456');
    submit();
    expect(closedContactNumber()?.number).toBe('98450123456');
  });

  it('shows no error for a saved number that fits its country', async () => {
    await render({ guest: existingGuest, isPrimary: true });

    expect(element.querySelector('mat-error')).toBeNull();
  });

  it("refuses a number that can't be checked when the countries fail, and can retry", async () => {
    countryService.listOptions.mockReturnValue(throwError(() => new Error('offline')));
    await render({ guest: existingGuest, isPrimary: true });
    expect(element.textContent).toContain("Countries couldn't be loaded.");
    submit();
    expect(dialogRef.close).not.toHaveBeenCalled();

    countryService.listOptions.mockReturnValue(of(countryList));
    component['loadCountries']();
    await fixture.whenStable();
    submit();
    expect(closedContactNumber()?.number).toBe('9845012345');
    expect(element.textContent).not.toContain("Countries couldn't be loaded.");
  });

  it('edits a guest keeping its identity', async () => {
    await render({ guest: existingGuest, isPrimary: true });
    form().controls.lastName.setValue('Rao-Kumar');

    submit();

    const { number, country } = existingGuest.contactNumber!;
    expect(dialogRef.close).toHaveBeenCalledWith({
      ...existingGuest,
      lastName: 'Rao-Kumar',
      contactNumber: { number, country },
    });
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

    expect(dialogRef.close).toHaveBeenCalledWith(
      expect.objectContaining({ guid: 'guest-1', address: ownAddress }),
    );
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
