import { WebsiteStatus } from '../types/enums/website';

/** Label and status-chip style of each website status. */
export const WEBSITE_STATUS_OPTIONS: Readonly<
  Record<WebsiteStatus, { label: string; chipClass: string }>
> = {
  [WebsiteStatus.NONE]: { label: $localize`No website`, chipClass: 'status-chip--inactive' },
  [WebsiteStatus.DRAFT_ONLY]: { label: $localize`Draft`, chipClass: 'status-chip--secondary' },
  [WebsiteStatus.PUBLISHED]: { label: $localize`Published`, chipClass: 'status-chip--active' },
  [WebsiteStatus.PUBLISHED_WITH_CHANGES]: {
    label: $localize`Unpublished changes`,
    chipClass: 'status-chip--warning',
  },
};
