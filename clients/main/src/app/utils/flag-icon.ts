import { FlagIconList } from '../data/flag-icon-list';

const FLAG_ICON_NAMES = new Set(FlagIconList.map((icon) => icon.name));

/**
 * The `<mat-icon>` name of a country's 4x3 flag, e.g. "IN" becomes "in_4_3".
 * Null when there is no flag for the code, so that no icon is shown.
 */
export function getFlagIconName(isoCode: string): string | null {
  const name = `${isoCode.toLowerCase()}_4_3`;
  return FLAG_ICON_NAMES.has(name) ? name : null;
}
