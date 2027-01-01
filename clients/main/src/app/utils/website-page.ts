import { LiveBlockType } from '../types/enums/website';
import {
  LiveBlockOptions,
  LiveBlockRenderer,
  WebsiteLiveData,
  WebsitePageToRender,
  WebsiteRoomTypeData,
} from '../types/interfaces/website';
import { WEBSITE_BASE_CSS } from '../data/website-options';
import { appConstants } from '../data/app-constants';

/*
 * Shared rendering of website pages, used by the editor canvas, previews and
 * the public site, so all of them show the same thing. It never imports
 * GrapesJS, which keeps the public site small.
 */

/** Escapes text for use inside HTML content or a quoted attribute. */
export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatPrice(amount: number, currencyCode: string, locale: string): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    // Unknown currency code: show the code next to the number.
    return `${currencyCode} ${new Intl.NumberFormat(locale).format(amount)}`;
  }
}

/** Whether a boolean block option is on; options missing from the placeholder are on. */
function isOptionOn(options: LiveBlockOptions, attribute: string): boolean {
  return options[attribute] !== 'false';
}

/** Room types that can be booked (at least one active room). */
function bookableRoomTypes(data: WebsiteLiveData): WebsiteRoomTypeData[] {
  return data.roomTypes.filter((roomType) => roomType.activeRoomCount > 0);
}

function renderRoomType(
  roomType: WebsiteRoomTypeData,
  options: LiveBlockOptions,
  locale: string,
): string {
  const meta = [
    $localize`Sleeps ${roomType.capacity}:capacity:`,
    roomType.activeRoomCount === 1
      ? $localize`1 room`
      : $localize`${roomType.activeRoomCount}:count: rooms`,
  ].join(' · ');
  const price = isOptionOn(options, 'data-show-price')
    ? `<p class="hs-room-type__price">${escapeHtml(formatPrice(Number(roomType.costPerNight), roomType.currencyCode, locale))} <span>${$localize`per night`}</span></p>`
    : '';
  const amenities =
    isOptionOn(options, 'data-show-amenities') && roomType.amenities.length > 0
      ? `<ul class="hs-room-type__amenities" aria-label="${escapeHtml($localize`Amenities`)}">${roomType.amenities
          .map((amenity) => `<li>${escapeHtml(amenity)}</li>`)
          .join('')}</ul>`
      : '';
  const description = roomType.description
    ? `<p class="hs-room-type__meta">${escapeHtml(roomType.description)}</p>`
    : '';
  return `<article class="hs-room-type"><h3>${escapeHtml(roomType.name)}</h3><p class="hs-room-type__meta">${escapeHtml(meta)}</p>${description}${price}${amenities}</article>`;
}

/** The currency most room types use; others are left out of the price range. */
function mostCommonCurrency(roomTypes: WebsiteRoomTypeData[]): string {
  const counts = new Map<string, number>();
  for (const roomType of roomTypes) {
    counts.set(roomType.currencyCode, (counts.get(roomType.currencyCode) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

/** Renderers of the live block types, by type. */
export function createLiveBlockRenderers(
  locale: string,
): Readonly<Record<LiveBlockType, LiveBlockRenderer>> {
  return {
    [LiveBlockType.ROOM_TYPES]: {
      render: (data, options) => {
        const roomTypes = bookableRoomTypes(data);
        if (roomTypes.length === 0) {
          return `<p class="hs-empty">${$localize`Rooms will be listed here soon.`}</p>`;
        }
        return `<div class="hs-room-types">${roomTypes.map((roomType) => renderRoomType(roomType, options, locale)).join('')}</div>`;
      },
    },
    [LiveBlockType.PRICE_RANGE]: {
      render: (data) => {
        const roomTypes = bookableRoomTypes(data);
        if (roomTypes.length === 0) {
          return '';
        }
        const currency = mostCommonCurrency(roomTypes);
        const prices = roomTypes
          .filter((roomType) => roomType.currencyCode === currency)
          .map((roomType) => Number(roomType.costPerNight));
        const min = formatPrice(Math.min(...prices), currency, locale);
        const max = formatPrice(Math.max(...prices), currency, locale);
        const rooms = roomTypes.reduce((total, roomType) => total + roomType.activeRoomCount, 0);
        const range =
          min === max
            ? $localize`Stays from ${min}:min: per night`
            : $localize`Stays from ${min}:min: to ${max}:max: per night`;
        const roomCount = rooms === 1 ? $localize`1 room` : $localize`${rooms}:count: rooms`;
        return `<p class="hs-price-range">${escapeHtml(`${range} · ${roomCount}`)}</p>`;
      },
    },
    [LiveBlockType.ADDRESS]: {
      render: (data) => {
        const { name, address } = data.organization;
        const lines = [
          [address.addressLine1, address.addressLine2].filter(Boolean).join(', '),
          address.landmark ?? '',
          `${address.city}, ${address.state} ${address.postalCode}`,
          address.country,
        ].filter((line) => line.trim().length > 0);
        return `<address class="hs-address"><strong>${escapeHtml(name)}</strong><br>${lines.map(escapeHtml).join('<br>')}</address>`;
      },
    },
    [LiveBlockType.ORG_NAME]: {
      render: (data) => escapeHtml(data.organization.name),
    },
  };
}

/** Reads a live block's options (its `data-*` attributes) from an element. */
export function readLiveBlockOptions(element: Element): LiveBlockOptions {
  const options: Record<string, string> = {};
  for (const attribute of Array.from(element.attributes)) {
    if (attribute.name.startsWith('data-')) {
      options[attribute.name] = attribute.value;
    }
  }
  return options;
}

/** Inner HTML of a live block; empty for unknown (future or removed) types. */
export function renderLiveBlock(
  type: string,
  options: LiveBlockOptions,
  data: WebsiteLiveData,
  locale: string,
): string {
  const renderer = createLiveBlockRenderers(locale)[type as LiveBlockType];
  return renderer ? renderer.render(data, options) : '';
}

/** Fills every live block placeholder of a page's HTML with current data. */
export function fillLiveBlocks(html: string, data: WebsiteLiveData, locale: string): string {
  const page = parsePage(html);
  fillPlaceholders(page, data, locale);
  return page.body.innerHTML;
}

function parsePage(html: string): Document {
  return new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
}

function fillPlaceholders(page: Document, data: WebsiteLiveData, locale: string): void {
  for (const element of Array.from(
    page.body.querySelectorAll(`[${appConstants.website.liveBlockAttribute}]`),
  )) {
    element.innerHTML = renderLiveBlock(
      element.getAttribute(appConstants.website.liveBlockAttribute) ?? '',
      readLiveBlockOptions(element),
      data,
      locale,
    );
  }
}

/** Links to other sites open in a new tab, since the page is shown inside a frame. */
function openExternalLinksInNewTab(page: Document): void {
  for (const link of Array.from(page.body.querySelectorAll('a[href]'))) {
    if (/^https?:\/\//i.test(link.getAttribute('href') ?? '')) {
      link.setAttribute('target', '_blank');
      link.setAttribute('rel', 'noopener noreferrer');
    }
  }
}

/**
 * The complete HTML document of a page, for a sandboxed iframe's `srcdoc`:
 * the base stylesheet, the page's CSS and its HTML with live blocks filled.
 * `about:srcdoc` as the base URL keeps in-page links (`#rooms`) inside the
 * frame instead of resolving them against the host page.
 */
export function buildSiteDocument(
  page: WebsitePageToRender,
  title: string,
  locale: string,
): string {
  const content = parsePage(page.html);
  fillPlaceholders(content, page.liveData, locale);
  openExternalLinksInNewTab(content);
  const css = page.css.replaceAll('</style', '<\\/style');
  return `<!doctype html><html lang="${escapeHtml(locale)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><base href="about:srcdoc"><title>${escapeHtml(title)}</title><style>${WEBSITE_BASE_CSS}</style><style>${css}</style></head><body>${content.body.innerHTML}</body></html>`;
}
