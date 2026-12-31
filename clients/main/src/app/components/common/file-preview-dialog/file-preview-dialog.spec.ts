import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { Observable, of, throwError } from 'rxjs';
import { FilePreviewSource } from '../../../types/interfaces/media';
import { FilePreviewDialog } from './file-preview-dialog';

describe('FilePreviewDialog', () => {
  const createObjectURL = vi.fn(() => 'blob:preview');
  const revokeObjectURL = vi.fn();

  const source = (
    fileName: string,
    contentType: string,
    load: () => Observable<Blob>,
  ): FilePreviewSource => ({
    fileName,
    contentType,
    load,
  });

  const render = async (sources: FilePreviewSource[]) => {
    await TestBed.configureTestingModule({
      imports: [FilePreviewDialog],
      providers: [{ provide: MAT_DIALOG_DATA, useValue: { sources } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(FilePreviewDialog);
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
  });

  it('shows an image with zoom and downloads it under its own name', async () => {
    const load = vi.fn(() => of(new Blob(['x'], { type: 'image/jpeg' })));
    const fixture = await render([source('guest-photo.jpg', 'image/jpeg', load)]);
    const element = fixture.nativeElement as HTMLElement;
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    expect(element.querySelector('img')?.getAttribute('src')).toBe('blob:preview');
    element.querySelector<HTMLButtonElement>('button[aria-label="Zoom in"]')!.click();
    fixture.detectChanges();
    expect(element.textContent).toContain('125%');

    [...element.querySelectorAll('button')]
      .find((button) => button.textContent?.includes('Download'))!
      .click();
    const anchor = click.mock.contexts[0] as HTMLAnchorElement;
    expect(anchor.download).toBe('guest-photo.jpg');
    expect(anchor.href).toBe('blob:preview');
  });

  it("offers a download for files it can't show", async () => {
    const fixture = await render([source('notes.txt', 'text/plain', () => of(new Blob(['x'])))]);

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Preview not available');
  });

  it('shows an error with Retry when the file fails to load, and retries', async () => {
    const load = vi
      .fn<() => Observable<Blob>>()
      .mockReturnValueOnce(throwError(() => new Error('offline')))
      .mockReturnValue(of(new Blob(['x'], { type: 'image/png' })));
    const fixture = await render([source('id-back.png', 'image/png', load)]);
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('[role="alert"]')?.textContent).toContain("couldn't be loaded");
    [...element.querySelectorAll('button')]
      .find((button) => button.textContent?.includes('Retry'))!
      .click();
    fixture.detectChanges();
    expect(load).toHaveBeenCalledTimes(2);
    expect(element.querySelector('img')).not.toBeNull();
  });

  it('switches between files and releases each object URL', async () => {
    const fixture = await render([
      source('front.png', 'image/png', () => of(new Blob(['a']))),
      source('back.png', 'image/png', () => of(new Blob(['b']))),
    ]);
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('h2')?.textContent).toContain('front.png');
    element.querySelectorAll<HTMLButtonElement>('mat-button-toggle button')[1].click();
    fixture.detectChanges();
    expect(element.querySelector('h2')?.textContent).toContain('back.png');
    fixture.destroy();
    expect(revokeObjectURL).toHaveBeenCalledTimes(2);
  });
});
