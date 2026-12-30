import { WebsiteLiveData } from '../types/interfaces/website';
import { buildSiteDocument, escapeHtml, fillLiveBlocks } from './website-page';

const liveData: WebsiteLiveData = {
  organization: {
    name: 'Sunrise <Guest> House',
    description: null,
    address: {
      addressLine1: '12 Temple Road',
      addressLine2: null,
      landmark: 'Near the ghat',
      city: 'Pune',
      state: 'Maharashtra',
      country: 'India',
      postalCode: 411001,
    },
  },
  roomTypes: [
    {
      guid: 'a',
      name: 'Family suite',
      description: null,
      capacity: 4,
      costPerNight: '3200.00',
      currencyCode: 'INR',
      amenities: ['Wi-Fi', 'Hot water'],
      activeRoomCount: 2,
    },
    {
      guid: 'b',
      name: 'Twin room',
      description: 'Two beds',
      capacity: 2,
      costPerNight: '1800.00',
      currencyCode: 'INR',
      amenities: [],
      activeRoomCount: 1,
    },
    {
      guid: 'c',
      name: 'Closed wing',
      description: null,
      capacity: 2,
      costPerNight: '900.00',
      currencyCode: 'INR',
      amenities: [],
      activeRoomCount: 0,
    },
  ],
};

const fill = (html: string, data = liveData) => {
  const container = document.createElement('div');
  container.innerHTML = fillLiveBlocks(html, data, 'en-IN');
  return container;
};

describe('website page rendering', () => {
  it('escapes HTML special characters', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;',
    );
  });

  it('lists bookable room types with prices and amenities', () => {
    const page = fill('<section data-hospitia-block="room-types"></section>');
    const cards = page.querySelectorAll('.hs-room-type');

    expect(cards.length).toBe(2);
    expect(cards[0].querySelector('h3')?.textContent).toBe('Family suite');
    expect(cards[0].textContent).toContain('Sleeps 4 · 2 rooms');
    expect(cards[0].querySelector('.hs-room-type__price')?.textContent).toContain('₹3,200');
    expect(cards[0].querySelectorAll('.hs-room-type__amenities li').length).toBe(2);
    expect(cards[1].textContent).toContain('1 room');
    expect(page.textContent).not.toContain('Closed wing');
  });

  it('hides prices and amenities when their options are off', () => {
    const page = fill(
      '<section data-hospitia-block="room-types" data-show-price="false" data-show-amenities="false"></section>',
    );

    expect(page.querySelector('.hs-room-type__price')).toBeNull();
    expect(page.querySelector('.hs-room-type__amenities')).toBeNull();
  });

  it('shows a friendly message when no room can be booked', () => {
    const page = fill('<section data-hospitia-block="room-types"></section>', {
      ...liveData,
      roomTypes: [],
    });

    expect(page.textContent).toBe('Rooms will be listed here soon.');
  });

  it('shows the price range and room count', () => {
    const page = fill('<div data-hospitia-block="price-range"></div>');

    expect(page.textContent).toBe('Stays from ₹1,800 to ₹3,200 per night · 3 rooms');
  });

  it('escapes organization data in the address and name blocks', () => {
    const page = fill(
      '<section data-hospitia-block="address"></section><span data-hospitia-block="org-name"></span>',
    );

    expect(page.querySelector('address strong')?.textContent).toBe('Sunrise <Guest> House');
    expect(page.querySelector('address')?.innerHTML).toContain('Near the ghat');
    expect(page.querySelector('span')?.textContent).toBe('Sunrise <Guest> House');
    expect(page.querySelector('span')?.children.length).toBe(0);
  });

  it('leaves unknown live block types empty', () => {
    expect(fill('<div data-hospitia-block="future-block">old</div>').textContent).toBe('');
  });

  it('builds a document whose in-page links stay in the frame and external links open a new tab', () => {
    const html = buildSiteDocument(
      {
        html: '<a href="#rooms">Rooms</a><a href="https://maps.example.com">Map</a>',
        css: 'body{color:red}</style><b>',
        liveData,
      },
      'Sunrise',
      'en-IN',
    );
    const document = new DOMParser().parseFromString(html, 'text/html');
    const [inPage, external] = Array.from(document.querySelectorAll('a'));

    expect(document.querySelector('base')?.getAttribute('href')).toBe('about:srcdoc');
    expect(document.title).toBe('Sunrise');
    expect(inPage.getAttribute('target')).toBeNull();
    expect(external.getAttribute('target')).toBe('_blank');
    expect(external.getAttribute('rel')).toBe('noopener noreferrer');
    // The page CSS can't close its <style> element early.
    expect(document.querySelectorAll('b').length).toBe(0);
  });
});
