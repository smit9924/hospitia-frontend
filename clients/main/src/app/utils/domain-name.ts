import { DOMAIN_NAME_MAX_LENGTH } from '../data/domain-name-options';

/** Trims and lowercases a subdomain typed by a user. */
export function normalizeSubdomain(value: string): string {
  return value.trim().toLowerCase();
}

/**
 * Suggests a subdomain from an organization name, e.g. "Sunrise Guest House"
 * → "sunrise-guest-house". Accents are dropped, other characters become
 * single hyphens, and leading characters that aren't letters are removed.
 * The result may still be too short; the form's validators report that.
 */
export function suggestSubdomain(organizationName: string): string {
  return organizationName
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^[^a-z]+/, '')
    .slice(0, DOMAIN_NAME_MAX_LENGTH)
    .replace(/-+$/, '');
}

/**
 * The subdomain of an organization-site host, e.g. "sunrise" for
 * "sunrise.hospitia.in" with the suffix ".hospitia.in"; null when the host
 * is not a site host (such as the main app's host itself).
 */
export function subdomainFromHost(hostname: string, siteHostSuffix: string): string | null {
  const host = hostname.toLowerCase();
  const suffix = siteHostSuffix.toLowerCase();
  if (!host.endsWith(suffix)) {
    return null;
  }
  const label = host.slice(0, -suffix.length);
  return label && !label.includes('.') ? label : null;
}
