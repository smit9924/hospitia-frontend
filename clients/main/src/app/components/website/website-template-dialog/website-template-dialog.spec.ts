import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { WEBSITE_TEMPLATES } from '../../../data/website-templates';
import { WebsiteTemplateDialog } from './website-template-dialog';

describe('WebsiteTemplateDialog', () => {
  it('previews the selected template with current data', async () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            siteName: 'Sunrise Guest House',
            liveData: {
              organization: {
                name: 'Sunrise Guest House',
                description: null,
                address: {
                  addressLine1: 'a',
                  addressLine2: null,
                  landmark: null,
                  city: 'c',
                  state: 's',
                  country: 'x',
                  postalCode: 1,
                },
              },
              roomTypes: [],
            },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(WebsiteTemplateDialog);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const srcdoc = () => element.querySelector('iframe')!.getAttribute('srcdoc')!;

    expect(element.querySelectorAll('mat-radio-button').length).toBe(WEBSITE_TEMPLATES.length);
    expect(srcdoc()).toContain('Welcome to');
    expect(srcdoc()).toContain('Sunrise Guest House');

    element.querySelectorAll<HTMLInputElement>('mat-radio-button input')[1].click();
    await fixture.whenStable();
    expect(srcdoc()).not.toContain('Welcome to');
    expect(srcdoc()).toContain('Rooms will be listed here soon.');
  });
});
