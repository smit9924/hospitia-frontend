import { inject, Injectable } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import {
  FilePreviewDialog,
  FilePreviewDialogData,
} from '../../components/common/file-preview-dialog/file-preview-dialog';
import { FilePreviewSource } from '../../types/interfaces/media';

/**
 * Opens the shared file preview: pass one file, or several (e.g. an ID's
 * front and back) to switch between them.
 */
@Injectable({
  providedIn: 'root',
})
export class FilePreview {
  private readonly matDialog = inject(MatDialog);

  open(
    sources: FilePreviewSource | FilePreviewSource[],
    initialIndex = 0,
  ): MatDialogRef<FilePreviewDialog> {
    return this.matDialog.open<FilePreviewDialog, FilePreviewDialogData>(FilePreviewDialog, {
      data: { sources: Array.isArray(sources) ? sources : [sources], initialIndex },
      width: '960px',
      maxWidth: '95vw',
      panelClass: 'full-screen-dialog-mobile',
      autoFocus: 'dialog',
    });
  }
}
