import { HttpErrorResponse } from '@angular/common/http';
import { ErrorCodes } from '../types/enums/error-codes';
import { domainNameUnavailableReason, websiteErrorMessage } from './website-errors';

const apiError = (errorCode: ErrorCodes, status = 409) =>
  new HttpErrorResponse({ status, error: { errorCode, message: 'server text', metadata: null } });

describe('website error messages', () => {
  it.each([
    [ErrorCodes.DOMAIN_NAME_INVALID, 'invalid'],
    [ErrorCodes.DOMAIN_NAME_REQUIRED, 'invalid'],
    [ErrorCodes.DOMAIN_NAME_TAKEN, 'taken'],
    [ErrorCodes.DOMAIN_NAME_RESERVED, 'reserved'],
  ])('maps code %s to "%s"', (code, reason) => {
    expect(domainNameUnavailableReason(apiError(code))).toBe(reason);
  });

  it('treats request validation failures as invalid and other errors as unknown', () => {
    expect(domainNameUnavailableReason(new HttpErrorResponse({ status: 422 }))).toBe('invalid');
    expect(domainNameUnavailableReason(new HttpErrorResponse({ status: 0 }))).toBeNull();
  });

  it('never shows the server message', () => {
    expect(websiteErrorMessage(apiError(ErrorCodes.WEBSITE_DRAFT_CONFLICT))).toBe(
      'Someone else saved this draft. Reload it to see their changes.',
    );
    expect(websiteErrorMessage(apiError(ErrorCodes.WEBSITE_ASSET_TOO_LARGE, 413))).toBe(
      'The image is larger than 5 MB.',
    );
    expect(
      websiteErrorMessage(new HttpErrorResponse({ status: 500, error: { message: 'boom' } })),
    ).toBe('Something went wrong. Check the connection and try again.');
  });
});
