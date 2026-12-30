import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { appRoutes } from '../../../data/app-routes';
import { DomainName } from '../../../services/domain-name/domain-name';
import { Snackbar } from '../../../services/snackbar';
import { ErrorCodes } from '../../../types/enums/error-codes';
import { AddReservedDomainName } from './add-reserved-domain-name';

describe('AddReservedDomainName', () => {
  const service = { addReserved: vi.fn() };

  const render = async () => {
    await TestBed.configureTestingModule({
      imports: [AddReservedDomainName],
      providers: [
        provideRouter([]),
        { provide: DomainName, useValue: service },
        { provide: Snackbar, useValue: { open: vi.fn() } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(AddReservedDomainName);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const submit = async (value: string) => {
      const input = element.querySelector('input')!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      element.querySelector('form')!.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
    };
    return { element, submit };
  };

  beforeEach(() => vi.clearAllMocks());

  it('reserves the lowercased name and returns to the listing', async () => {
    service.addReserved.mockReturnValue(of({ guid: 'g', name: 'events', isReserved: true }));
    const { submit } = await render();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    await submit('Events');

    expect(service.addReserved).toHaveBeenCalledWith({ name: 'events' });
    expect(navigate).toHaveBeenCalledWith(appRoutes.domainNameListing);
  });

  it("doesn't send an invalid name", async () => {
    const { submit, element } = await render();
    await submit('-bad-');

    expect(service.addReserved).not.toHaveBeenCalled();
    expect(element.querySelector('mat-error')?.textContent).toContain('lowercase letters');
  });

  it('explains when the name is already used by an organization', async () => {
    service.addReserved.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { errorCode: ErrorCodes.DOMAIN_NAME_TAKEN },
          }),
      ),
    );
    const { submit, element } = await render();
    await submit('sunrise');

    expect(element.textContent).toContain(
      'An organization already uses this name as its web address.',
    );
  });
});
