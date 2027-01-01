import { WebsiteStatus } from '../types/enums/website';
import { WebsiteDevice, WebsiteStatusOption } from '../types/interfaces/website';

/** Label and status-chip style of each website status. */
export const WEBSITE_STATUS_OPTIONS: Readonly<Record<WebsiteStatus, WebsiteStatusOption>> = {
  [WebsiteStatus.NONE]: { label: $localize`No website`, chipClass: 'status-chip--inactive' },
  [WebsiteStatus.DRAFT_ONLY]: { label: $localize`Draft`, chipClass: 'status-chip--secondary' },
  [WebsiteStatus.PUBLISHED]: { label: $localize`Published`, chipClass: 'status-chip--active' },
  [WebsiteStatus.PUBLISHED_WITH_CHANGES]: {
    label: $localize`Unpublished changes`,
    chipClass: 'status-chip--warning',
  },
};

/** Device widths of the editor canvas and the previews. */
export const WEBSITE_DEVICES: readonly WebsiteDevice[] = [
  { id: 'desktop', label: $localize`Desktop`, icon: 'desktop', width: '' },
  { id: 'tablet', label: $localize`Tablet`, icon: 'tablet', width: '768px' },
  { id: 'mobile', label: $localize`Mobile`, icon: 'smartphone', width: '375px' },
];

/**
 * Stylesheet every published page gets before its own CSS: the look of the
 * live blocks and of the basic blocks. Pages override it through the
 * custom properties (e.g. `--hs-accent`) or their own rules.
 */
export const WEBSITE_BASE_CSS = `
:root { --hs-accent: #1f6e64; --hs-accent-contrast: #ffffff; --hs-text: #1d2725; --hs-muted: #4f5d5a; --hs-surface: #ffffff; --hs-surface-alt: #f2f6f5; --hs-border: #d5dfdc; }
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: var(--hs-text); background: var(--hs-surface); line-height: 1.5; }
img { max-width: 100%; height: auto; }
a { color: var(--hs-accent); }
.hs-section { max-width: 1080px; margin: 0 auto; padding: 32px 24px; }
.hs-columns { display: flex; flex-wrap: wrap; gap: 24px; }
.hs-columns > * { flex: 1 1 240px; min-height: 48px; }
.hs-button { display: inline-block; padding: 12px 24px; border-radius: 999px; background: var(--hs-accent); color: var(--hs-accent-contrast); text-decoration: none; font-weight: 600; }
.hs-spacer { height: 48px; }
.hs-room-types { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }
.hs-room-type { border: 1px solid var(--hs-border); border-radius: 16px; padding: 20px; background: var(--hs-surface); }
.hs-room-type h3 { margin: 0 0 4px; font-size: 1.15rem; }
.hs-room-type__meta { margin: 0; color: var(--hs-muted); font-size: .9rem; }
.hs-room-type__price { margin: 12px 0 0; font-size: 1.25rem; font-weight: 700; color: var(--hs-accent); }
.hs-room-type__price span { font-size: .85rem; font-weight: 400; color: var(--hs-muted); }
.hs-room-type__amenities { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0 0; padding: 0; list-style: none; }
.hs-room-type__amenities li { padding: 2px 10px; border-radius: 999px; background: var(--hs-surface-alt); font-size: .8rem; }
.hs-price-range { margin: 0; font-size: 1.05rem; }
.hs-address { font-style: normal; line-height: 1.6; }
.hs-empty { margin: 0; color: var(--hs-muted); }
@media (max-width: 600px) { .hs-section { padding: 24px 16px; } }
`;
