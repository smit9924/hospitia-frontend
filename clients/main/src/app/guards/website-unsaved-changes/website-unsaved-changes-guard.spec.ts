import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { firstValueFrom, isObservable, Observable, of } from 'rxjs';
import { Dialog } from '../../services/dialog';
import { HasUnsavedChanges } from '../../types/interfaces/website';
import { websiteUnsavedChangesGuard } from './website-unsaved-changes-guard';

describe('websiteUnsavedChangesGuard', () => {
  const dialog = { openConfirmDialog: vi.fn() };

  const run = (hasChanges: boolean) => {
    TestBed.configureTestingModule({ providers: [{ provide: Dialog, useValue: dialog }] });
    const component: HasUnsavedChanges = { hasUnsavedChanges: () => hasChanges };
    return TestBed.runInInjectionContext(() =>
      websiteUnsavedChangesGuard(
        component,
        {} as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot,
        {} as RouterStateSnapshot,
      ),
    );
  };

  beforeEach(() => vi.clearAllMocks());

  it('lets the user leave when everything is saved', () => {
    expect(run(false)).toBe(true);
    expect(dialog.openConfirmDialog).not.toHaveBeenCalled();
  });

  it.each([
    [true, true],
    [undefined, false],
  ])('asks first when there are unsaved changes (answer %s → %s)', async (answer, leaves) => {
    dialog.openConfirmDialog.mockReturnValue({ afterClosed: () => of(answer) });
    const result = run(true);

    expect(isObservable(result)).toBe(true);
    expect(await firstValueFrom(result as Observable<boolean>)).toBe(leaves);
  });
});
