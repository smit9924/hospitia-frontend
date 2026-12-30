import { AbstractControl, AsyncValidatorFn, ValidationErrors } from '@angular/forms';
import { catchError, map, Observable, of, switchMap, timer } from 'rxjs';
import { DomainName } from '../../../services/domain-name/domain-name';
import { normalizeSubdomain } from '../../../utils/domain-name';
import { domainNameUnavailableReason } from '../../../utils/website-errors';

/**
 * Async validator asking the API whether a subdomain can be used, after the
 * user stops typing. Errors: `subdomainInvalid`, `subdomainTaken` or
 * `subdomainReserved`. Other failures (e.g. offline) don't block the form;
 * the create request checks the name again.
 */
export function subdomainAvailabilityValidator(
  domainNameService: DomainName,
  debounceTimeMs = 400,
): AsyncValidatorFn {
  return (control: AbstractControl): Observable<ValidationErrors | null> => {
    const name = normalizeSubdomain(String(control.value ?? ''));
    if (!name) {
      return of(null);
    }
    return timer(debounceTimeMs).pipe(
      switchMap(() => domainNameService.checkAvailability(name)),
      map(() => null),
      catchError((error: unknown) => {
        switch (domainNameUnavailableReason(error)) {
          case 'invalid':
            return of({ subdomainInvalid: true });
          case 'taken':
            return of({ subdomainTaken: true });
          case 'reserved':
            return of({ subdomainReserved: true });
          default:
            return of(null);
        }
      }),
    );
  };
}
