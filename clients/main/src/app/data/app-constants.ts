/** Application-wide constant values, grouped by purpose. */
export const appConstants = {
  httpHeaders: {
    // Active organization GUID sent to the booking service; validated server-side.
    activeOrganizationGuid: 'X-Active-Organization-Guid',
  },
  // ISO 4217 code preselected wherever a price is entered (e.g. room type cost per night).
  defaultCurrencyCode: 'INR',
  elementIds: {
    // Description of the organization selection dialog (its aria-describedby target).
    organizationSelectionDescription: 'organization-selection-description',
  },
  contactNumber: {
    // Country calling code without "+": one to three digits, no leading zero.
    dialCodePattern: /^[1-9][0-9]{0,2}$/,
    // A contact number's digit count: a whole number from 1 to 15.
    digitsPattern: /^([1-9]|1[0-5])$/,
  },
  domainName: {
    // An organization's subdomain (its permanent web address label); same rules as the
    // booking service's `domain_name_rules`.
    minLength: 3,
    maxLength: 30,
    // Starts with a letter; lowercase letters, digits and single hyphens; ends with a letter or digit.
    pattern: /^[a-z](?:[a-z0-9]|-(?=[a-z0-9]))*$/,
  },
  website: {
    // Attribute that marks a live block placeholder and names its type.
    liveBlockAttribute: 'data-hospitia-block',
  },
} as const;
