import { IconList } from '../data/icon-list';
import { getFlagIconName } from './flag-icon';

describe('getFlagIconName', () => {
  it('returns the registered 4x3 flag of a country', () => {
    expect(getFlagIconName('IN')).toBe('in_4_3');
    expect(IconList).toContainEqual({ name: 'in_4_3', src: 'assets/icons/flags/4x3/in.svg' });
    expect(IconList).toContainEqual({ name: 'in_1_1', src: 'assets/icons/flags/1x1/in.svg' });
  });

  it('returns null when there is no flag for the code', () => {
    expect(getFlagIconName('ZZ')).toBeNull();
  });

  it('keeps every icon name unique', () => {
    expect(new Set(IconList.map((icon) => icon.name)).size).toBe(IconList.length);
  });
});
