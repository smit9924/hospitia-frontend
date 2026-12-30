import { TestBed } from '@angular/core/testing';
import { PublicSiteProblem } from '../../../types/interfaces/website';
import { SiteNotFound } from './site-not-found';

describe('SiteNotFound', () => {
  const render = async (problem: PublicSiteProblem) => {
    const fixture = TestBed.createComponent(SiteNotFound);
    fixture.componentRef.setInput('problem', problem);
    await fixture.whenStable();
    return fixture;
  };

  it.each([
    ['notFound', "This website doesn't exist"],
    ['notPublished', "This website isn't available yet"],
  ] as const)('explains the %s case and links to Hospitia', async (problem, heading) => {
    const element: HTMLElement = (await render(problem)).nativeElement;

    expect(element.querySelector('h1')?.textContent).toBe(heading);
    expect(element.querySelector('a')?.textContent?.trim()).toBe('Go to Hospitia');
  });

  it('offers a retry when loading failed', async () => {
    const fixture = await render('loadFailed');
    const retried = vi.fn();
    fixture.componentInstance.retry.subscribe(retried);
    (fixture.nativeElement as HTMLElement).querySelector('button')!.click();

    expect(retried).toHaveBeenCalled();
  });
});
