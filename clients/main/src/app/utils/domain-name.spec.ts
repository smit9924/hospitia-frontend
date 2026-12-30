import { normalizeSubdomain, subdomainFromHost, suggestSubdomain } from './domain-name';

describe('domain-name utils', () => {
  it.each([
    ['Sunrise Guest House', 'sunrise-guest-house'],
    ['  Café  Ganga!! ', 'cafe-ganga'],
    ['123 Lake View', 'lake-view'],
    ['Shree   Ram -- Bhavan', 'shree-ram-bhavan'],
    ['A very long guest house name that keeps going', 'a-very-long-guest-house-name-t'],
    ['!!!', ''],
  ])('suggests "%s" → "%s"', (name, expected) => {
    expect(suggestSubdomain(name)).toBe(expected);
  });

  it('never suggests a name ending with a hyphen after cutting to 30 characters', () => {
    expect(suggestSubdomain('abcdefghijklmnopqrstuvwxyz abcd efg')).toBe(
      'abcdefghijklmnopqrstuvwxyz-abc',
    );
    expect(suggestSubdomain('abcdefghijklmnopqrstuvwxyzabc d')).toBe(
      'abcdefghijklmnopqrstuvwxyzabc',
    );
  });

  it('trims and lowercases typed subdomains', () => {
    expect(normalizeSubdomain('  Sunrise-Pune ')).toBe('sunrise-pune');
  });

  it.each([
    ['sunrise.hospitia.in', 'sunrise'],
    ['SUNRISE.Hospitia.IN', 'sunrise'],
    ['hospitia.in', null],
    ['.hospitia.in', null],
    ['a.b.hospitia.in', null],
    ['example.com', null],
  ])('reads the subdomain of %s', (host, expected) => {
    expect(subdomainFromHost(host, '.hospitia.in')).toBe(expected);
  });
});
