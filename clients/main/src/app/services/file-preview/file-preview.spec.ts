import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { FilePreviewDialog } from '../../components/common/file-preview-dialog/file-preview-dialog';
import { FilePreviewSource } from '../../types/interfaces/media';
import { FilePreview } from './file-preview';

describe('FilePreview', () => {
  const matDialog = { open: vi.fn() };
  const source: FilePreviewSource = {
    fileName: 'id-front.pdf',
    contentType: 'application/pdf',
    load: () => of(new Blob()),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({ providers: [{ provide: MatDialog, useValue: matDialog }] });
  });

  it('opens the preview dialog with one or several files', () => {
    const service = TestBed.inject(FilePreview);

    service.open(source);
    service.open([source, { ...source, fileName: 'id-back.png' }], 1);

    expect(matDialog.open.mock.calls[0][0]).toBe(FilePreviewDialog);
    expect(matDialog.open.mock.calls[0][1].data).toEqual({ sources: [source], initialIndex: 0 });
    expect(matDialog.open.mock.calls[1][1].data.sources).toHaveLength(2);
    expect(matDialog.open.mock.calls[1][1].data.initialIndex).toBe(1);
    expect(matDialog.open.mock.calls[0][1].panelClass).toBe('full-screen-dialog-mobile');
  });
});
