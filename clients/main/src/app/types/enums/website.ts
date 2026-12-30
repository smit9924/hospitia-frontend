/** Lifecycle of a website version (`website_versions.status`). */
export enum WebsiteVersionStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
}

/** Summary of an organization's website in the admin listing. */
export enum WebsiteStatus {
  NONE = 'none',
  DRAFT_ONLY = 'draft_only',
  PUBLISHED = 'published',
  PUBLISHED_WITH_CHANGES = 'published_with_changes',
}

/** Kinds of live blocks: placeholders filled with current organization data. */
export enum LiveBlockType {
  ROOM_TYPES = 'room-types',
  PRICE_RANGE = 'price-range',
  ADDRESS = 'address',
  ORG_NAME = 'org-name',
}
