import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProgressLoader } from './progress-loader';

describe('ProgressLoader', () => {
  let fixture: ComponentFixture<ProgressLoader>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProgressLoader],
    }).compileComponents();

    fixture = TestBed.createComponent(ProgressLoader);
    fixture.componentRef.setInput('state', {
      title: 'Checking in guests',
      steps: [
        { label: 'Uploading guest photos (2/2)', status: 'done' },
        { label: 'Uploading ID proofs (1/2)', status: 'active' },
        { label: 'Checking in', status: 'pending' },
      ],
    });
    await fixture.whenStable();
  });

  it('announces the title and every step', () => {
    const status: HTMLElement = fixture.nativeElement.querySelector('[role="status"]');
    const steps = Array.from(status.querySelectorAll('li')).map((item) =>
      item.textContent?.replace(/\s+/g, ' ').trim(),
    );

    expect(status.textContent).toContain('Checking in guests');
    expect(steps).toEqual([
      'Uploading guest photos (2/2) (done)',
      'Uploading ID proofs (1/2) (in progress)',
      'Checking in',
    ]);
  });

  it('marks the active and done steps', () => {
    const dots: HTMLElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('.progress-loader-step-dot'),
    );

    expect(dots[0].classList).toContain('progress-loader-step-dot--done');
    expect(dots[1].classList).toContain('progress-loader-step-dot--active');
    expect(dots[2].classList).not.toContain('progress-loader-step-dot--active');
  });
});
