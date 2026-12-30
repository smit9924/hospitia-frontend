import { LiveBlockType } from '../types/enums/website';
import {
  LiveBlockDefinition,
  StaticBlockDefinition,
  WebsiteDevice,
} from '../types/interfaces/website';

/** Attribute that marks a live block placeholder and names its type. */
export const LIVE_BLOCK_ATTRIBUTE = 'data-hospitia-block';

/** Live blocks: placeholders the website fills with current organization data. */
export const LIVE_BLOCK_DEFINITIONS: Readonly<Record<LiveBlockType, LiveBlockDefinition>> = {
  [LiveBlockType.ROOM_TYPES]: {
    type: LiveBlockType.ROOM_TYPES,
    label: $localize`Room types & prices`,
    tagName: 'section',
    options: [
      { attribute: 'data-show-price', label: $localize`Show prices`, defaultValue: true },
      { attribute: 'data-show-amenities', label: $localize`Show amenities`, defaultValue: true },
    ],
  },
  [LiveBlockType.PRICE_RANGE]: {
    type: LiveBlockType.PRICE_RANGE,
    label: $localize`Price range`,
    tagName: 'div',
    options: [],
  },
  [LiveBlockType.ADDRESS]: {
    type: LiveBlockType.ADDRESS,
    label: $localize`Address`,
    tagName: 'section',
    options: [],
  },
  [LiveBlockType.ORG_NAME]: {
    type: LiveBlockType.ORG_NAME,
    label: $localize`Organization name`,
    tagName: 'span',
    options: [],
  },
};

/** Basic blocks of the editor's blocks panel. */
export const STATIC_BLOCKS: readonly StaticBlockDefinition[] = [
  {
    id: 'heading-text',
    label: $localize`Heading and text`,
    content: `<section class="hs-section"><h2>${$localize`A heading`}</h2><p>${$localize`Write something about your guest house.`}</p></section>`,
  },
  {
    id: 'two-columns',
    label: $localize`Two columns`,
    content: `<section class="hs-section hs-columns"><div><p>${$localize`Left column`}</p></div><div><p>${$localize`Right column`}</p></div></section>`,
  },
  {
    id: 'button',
    label: $localize`Button`,
    content: `<p class="hs-section"><a class="hs-button" href="#contact">${$localize`Contact us`}</a></p>`,
  },
  {
    id: 'spacer',
    label: $localize`Spacer`,
    content: '<div class="hs-spacer"></div>',
  },
];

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
