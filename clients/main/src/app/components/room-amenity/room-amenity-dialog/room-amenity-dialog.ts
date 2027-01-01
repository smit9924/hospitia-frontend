import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { RoomAmenityListItem } from '../../../types/interfaces/room-amenity';
import { RoomAmenityForm } from '../room-amenity-form/room-amenity-form';
import { RoomAmenityDialogData } from '../../../types/interfaces/room-amenity';

/**
 * Dialog to create a room amenity without leaving the current form (e.g.
 * the room type form). Closes with the created amenity, or null when
 * cancelled.
 */
@Component({
  selector: 'app-room-amenity-dialog',
  imports: [MatDialogModule, RoomAmenityForm],
  templateUrl: './room-amenity-dialog.html',
  styleUrl: './room-amenity-dialog.scss',
})
export class RoomAmenityDialog {
  private readonly dialogRef = inject(MatDialogRef<RoomAmenityDialog, RoomAmenityListItem | null>);
  protected readonly data = inject<RoomAmenityDialogData>(MAT_DIALOG_DATA);

  protected onAmenitySaved(amenity: RoomAmenityListItem): void {
    this.dialogRef.close(amenity);
  }

  protected onCancel(): void {
    this.dialogRef.close(null);
  }
}
