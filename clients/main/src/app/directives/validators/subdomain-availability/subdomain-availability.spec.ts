import { HttpErrorResponse } from '@angular/common/http';
import { FormControl } from '@angular/forms';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';
import { DomainName } from '../../../services/domain-name/domain-name';
import { ErrorCodes } from '../../../types/enums/error-codes';
import { subdomainAvailabilityValidator } from './subdomain-availability';

describe('subdomainAvailabilityValidator', () => {
  const check = (response: Observable<null>, value = 'Sunrise ') => {
    const service = { checkAvailability: vi.fn(() => response) };
    const validator = subdomainAvailabilityValidator(service as unknown as DomainName, 0);
    return {
      service,
      result: firstValueFrom(validator(new FormControl(value)) as Observable<unknown>),
    };
  };
  const failure = (errorCode: ErrorCodes) =>
    throwError(() => new HttpErrorResponse({ status: 409, error: { errorCode } }));

  it('passes an available name, checking it normalized', async () => {
    const { service, result } = check(of(null));

    expect(await result).toBeNull();
    expect(service.checkAvailability).toHaveBeenCalledWith('sunrise');
  });

  it.each([
    [ErrorCodes.DOMAIN_NAME_TAKEN, { subdomainTaken: true }],
    [ErrorCodes.DOMAIN_NAME_RESERVED, { subdomainReserved: true }],
    [ErrorCodes.DOMAIN_NAME_INVALID, { subdomainInvalid: true }],
  ])('reports code %s', async (code, expected) => {
    expect(await check(failure(code)).result).toEqual(expected);
  });

  it("doesn't block the form when the check itself fails", async () => {
    const offline = throwError(() => new HttpErrorResponse({ status: 0 }));

    expect(await check(offline).result).toBeNull();
  });

  it("doesn't call the API for an empty value", async () => {
    const { service, result } = check(of(null), '');

    expect(await result).toBeNull();
    expect(service.checkAvailability).not.toHaveBeenCalled();
  });
});
