import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { WebsitePreviewDialogData } from '../../../types/interfaces/website';
import { WebsitePreviewDialog } from './website-preview-dialog';

describe('WebsitePreviewDialog', () => {
  it('shows the page and switches the preview width', async () => {
    const data: WebsitePreviewDialogData = {
      heading: 'Preview: draft',
      siteName: 'Sunrise',
      page: {
        html: '<p>Hi</p>',
        css: '',
        liveData: {
          organization: {
            name: 'Sunrise',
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
    };
    TestBed.configureTestingModule({ providers: [{ provide: MAT_DIALOG_DATA, useValue: data }] });
    const fixture = TestBed.createComponent(WebsitePreviewDialog);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const frameHost = () => element.querySelector<HTMLElement>('app-site-frame')!;

    expect(element.querySelector('h2')?.textContent).toBe('Preview: draft');
    expect(element.querySelector('iframe')?.getAttribute('srcdoc')).toContain('<p>Hi</p>');
    expect(frameHost().style.width).toBe('100%');

    element
      .querySelector<HTMLButtonElement>(
        'mat-button-toggle[aria-label="Mobile"] button, button[aria-label="Mobile"]',
      )!
      .click();
    await fixture.whenStable();
    expect(frameHost().style.width).toBe('375px');
  });
});
