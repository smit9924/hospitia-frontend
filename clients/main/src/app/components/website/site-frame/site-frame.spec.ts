import { TestBed } from '@angular/core/testing';
import { SiteFrame } from './site-frame';

describe('SiteFrame', () => {
  it('shows the page in a sandbox where scripts never run', async () => {
    const fixture = TestBed.createComponent(SiteFrame);
    fixture.componentRef.setInput('siteDocument', '<!doctype html><p>Hello</p>');
    fixture.componentRef.setInput('frameTitle', 'Sunrise Guest House');
    await fixture.whenStable();
    const frame: HTMLIFrameElement = fixture.nativeElement.querySelector('iframe');

    expect(frame.getAttribute('sandbox')).toBe(
      'allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation',
    );
    expect(frame.getAttribute('sandbox')).not.toContain('allow-scripts');
    expect(frame.getAttribute('sandbox')).not.toContain('allow-same-origin');
    expect(frame.title).toBe('Sunrise Guest House');
    expect(frame.getAttribute('srcdoc')).toContain('<p>Hello</p>');
  });
});
