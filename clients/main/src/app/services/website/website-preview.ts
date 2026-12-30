import { inject, Injectable } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { WebsitePreviewDialog } from '../../components/website/website-preview-dialog/website-preview-dialog';
import { WebsitePreviewDialogData } from '../../types/interfaces/website';

/** Opens the website preview dialog. */
@Injectable({
  providedIn: 'root',
})
export class WebsitePreview {
  private readonly matDialog = inject(MatDialog);

  open(data: WebsitePreviewDialogData): MatDialogRef<WebsitePreviewDialog> {
    return this.matDialog.open(WebsitePreviewDialog, {
      data,
      width: '1200px',
      maxWidth: '95vw',
      panelClass: 'full-screen-dialog-mobile',
      autoFocus: 'dialog',
    });
  }
}
