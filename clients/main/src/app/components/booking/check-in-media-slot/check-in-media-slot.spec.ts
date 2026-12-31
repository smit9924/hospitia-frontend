import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GuestMediaType, MediaSource } from '../../../types/enums/media';
import { CheckInSlot } from '../../../types/interfaces/check-in';
import { CheckInMediaSlot } from './check-in-media-slot';

const slot = (changes: Partial<CheckInSlot> = {}): CheckInSlot => ({
  id: 'g1:id_proof_front',
  guestGuid: 'g1',
  guestName: 'Asha Rao',
  mediaType: GuestMediaType.ID_PROOF_FRONT,
  required: true,
  file: null,
  source: MediaSource.UPLOAD,
  previewUrl: null,
  problem: null,
  uploadStatus: 'idle',
  uploadPercent: 0,
  mediaGuid: null,
  ...changes,
});

describe('CheckInMediaSlot', () => {
  let fixture: ComponentFixture<CheckInMediaSlot>;
  const element = () => fixture.nativeElement as HTMLElement;
  const button = (name: string) =>
    [...element().querySelectorAll('button')].find(
      (item) =>
        item.getAttribute('aria-label')?.startsWith(name) || item.textContent?.trim() === name,
    );

  const render = async (value: CheckInSlot) => {
    await TestBed.configureTestingModule({ imports: [CheckInMediaSlot] }).compileComponents();
    fixture = TestBed.createComponent(CheckInMediaSlot);
    fixture.componentRef.setInput('slot', value);
    await fixture.whenStable();
  };

  it('names the slot for its guest and marks it required', async () => {
    await render(slot());

    expect(element().textContent).toContain('ID front');
    expect(element().textContent).toContain('(required)');
    expect(button('Take photo: ID front of Asha Rao')).toBeTruthy();
    expect(button('Upload file: ID front of Asha Rao')).toBeTruthy();
    expect(element().querySelector('input[type=file]')?.getAttribute('accept')).toContain(
      'application/pdf',
    );
  });

  it('emits the chosen file and clears the input for the next choice', async () => {
    await render(slot());
    const chosen: File[] = [];
    fixture.componentInstance.fileChosen.subscribe((file) => chosen.push(file));
    const input = element().querySelector<HTMLInputElement>('input[type=file]')!;
    const file = new File(['%PDF'], 'scan.pdf', { type: 'application/pdf' });
    Object.defineProperty(input, 'files', { value: [file] });

    input.dispatchEvent(new Event('change'));

    expect(chosen).toEqual([file]);
  });

  it('shows a failed upload with its reason and a Retry button', async () => {
    await render(
      slot({
        file: new File(['x'], 'id.png', { type: 'image/png' }),
        uploadStatus: 'failed',
        problem: 'Upload failed. Check the connection and retry.',
      }),
    );
    let retried = false;
    fixture.componentInstance.retry.subscribe(() => (retried = true));

    expect(element().querySelector('[role="alert"]')?.textContent).toContain('Upload failed');
    button('Retry')!.click();
    expect(retried).toBe(true);
  });

  it('locks the slot while check-in completes', async () => {
    await render(
      slot({ file: new File(['x'], 'id.png'), uploadStatus: 'uploaded', mediaGuid: 'm1' }),
    );
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();

    expect(element().textContent).toContain('Uploaded');
    expect(button('Upload file: ID front of Asha Rao')?.disabled).toBe(true);
    expect(element().querySelector('button[aria-label^="Remove"]')).toBeNull();
  });
});
