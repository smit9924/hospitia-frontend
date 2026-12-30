import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { ErrorCodes } from '../types/enums/error-codes';
import { ApiErrorResponse } from '../types/interfaces/common';
import { DomainNameUnavailableReason } from '../types/interfaces/domain-name';

/** The API error code of a failed request, if it has one. */
export function apiErrorCode(error: unknown): ErrorCodes | null {
  if (!(error instanceof HttpErrorResponse)) {
    return null;
  }
  return (error.error as ApiErrorResponse<unknown> | null)?.errorCode ?? null;
}

/** Why a subdomain can't be used, from an availability or create error; null for other errors. */
export function domainNameUnavailableReason(error: unknown): DomainNameUnavailableReason | null {
  switch (apiErrorCode(error)) {
    case ErrorCodes.DOMAIN_NAME_INVALID:
    case ErrorCodes.DOMAIN_NAME_REQUIRED:
      return 'invalid';
    case ErrorCodes.DOMAIN_NAME_TAKEN:
      return 'taken';
    case ErrorCodes.DOMAIN_NAME_RESERVED:
      return 'reserved';
    default:
      return error instanceof HttpErrorResponse &&
        error.status === HttpStatusCode.UnprocessableEntity
        ? 'invalid'
        : null;
  }
}

/** Message shown for a subdomain that can't be used. */
export const domainNameUnavailableMessages: Readonly<Record<DomainNameUnavailableReason, string>> =
  {
    invalid: $localize`Use 3–30 lowercase letters, digits or hyphens, starting with a letter.`,
    taken: $localize`This address is taken. Try another one.`,
    reserved: $localize`This address is reserved. Try another one.`,
  };

/**
 * Message for a failed website or domain-name request, by error code.
 * Server messages are never shown; unknown errors get a generic message.
 */
export function websiteErrorMessage(error: unknown): string {
  switch (apiErrorCode(error)) {
    case ErrorCodes.DOMAIN_NAME_INVALID:
      return domainNameUnavailableMessages.invalid;
    case ErrorCodes.DOMAIN_NAME_TAKEN:
      return domainNameUnavailableMessages.taken;
    case ErrorCodes.DOMAIN_NAME_RESERVED:
      return domainNameUnavailableMessages.reserved;
    case ErrorCodes.DOMAIN_NAME_NOT_FOUND:
      return $localize`This name no longer exists. Refresh the list.`;
    case ErrorCodes.DOMAIN_NAME_NOT_RESERVED:
    case ErrorCodes.DOMAIN_NAME_ASSIGNED:
      return $localize`This name belongs to an organization and can't be removed.`;
    case ErrorCodes.ORGANIZATION_SUBDOMAIN_MISSING:
      return $localize`This organization has no web address, so it can't have a website.`;
    case ErrorCodes.WEBSITE_NOT_FOUND:
      return $localize`This organization has no website yet.`;
    case ErrorCodes.WEBSITE_ALREADY_EXISTS:
      return $localize`This organization already has a website. Reload the page.`;
    case ErrorCodes.WEBSITE_DRAFT_CONFLICT:
      return $localize`Someone else saved this draft. Reload it to see their changes.`;
    case ErrorCodes.WEBSITE_NOTHING_TO_PUBLISH:
      return $localize`There are no changes to publish.`;
    case ErrorCodes.WEBSITE_VERSION_NOT_FOUND:
      return $localize`This version no longer exists. Reload the page.`;
    case ErrorCodes.WEBSITE_CONTENT_TOO_LARGE:
      return $localize`The page is too large to save. Remove some content and try again.`;
    case ErrorCodes.WEBSITE_CONTENT_NOT_ALLOWED:
      return $localize`The page contains code that isn't allowed, such as scripts. Remove it and try again.`;
    case ErrorCodes.WEBSITE_ASSET_TYPE_NOT_ALLOWED:
      return $localize`Use a JPEG, PNG or WebP image.`;
    case ErrorCodes.WEBSITE_ASSET_TOO_LARGE:
      return $localize`The image is larger than 5 MB.`;
    case ErrorCodes.WEBSITE_ASSET_EMPTY:
      return $localize`The image is empty.`;
    case ErrorCodes.WEBSITE_ORGANIZATION_REQUIRED:
    case ErrorCodes.ORGANIZATION_NOT_FOUND:
      return $localize`This organization doesn't exist or is inactive.`;
    default:
      return $localize`Something went wrong. Check the connection and try again.`;
  }
}
