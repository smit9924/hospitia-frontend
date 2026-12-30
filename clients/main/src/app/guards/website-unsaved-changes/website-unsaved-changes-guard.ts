import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { map } from 'rxjs';
import { Dialog } from '../../services/dialog';
import { HasUnsavedChanges } from '../../types/interfaces/website';

/** Asks before leaving the website editor while it has unsaved changes. */
export const websiteUnsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (component) => {
  if (!component.hasUnsavedChanges()) {
    return true;
  }
  return inject(Dialog)
    .openConfirmDialog(
      $localize`Leave without saving?`,
      $localize`Your latest changes aren't saved. If you leave now, they will be lost.`,
    )
    .afterClosed()
    .pipe(map((confirmed) => confirmed === true));
};
