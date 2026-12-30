/**
 * Rules of an organization's subdomain (its permanent web address label),
 * the same as the booking service's `domain_name_rules`.
 */
export const DOMAIN_NAME_MIN_LENGTH = 3;
export const DOMAIN_NAME_MAX_LENGTH = 30;
/** Starts with a letter; lowercase letters, digits and single hyphens; ends with a letter or digit. */
export const DOMAIN_NAME_PATTERN = /^[a-z](?:[a-z0-9]|-(?=[a-z0-9]))*$/;
