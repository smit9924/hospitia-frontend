import { Gender } from '../types/enums/booking';
import { genderOptions } from '../data/booking-options';
import { getGenderLabel } from './booking';

describe('booking options', () => {
  it('offers exactly Female, Male and Other as guest genders', () => {
    expect(genderOptions.map((option) => option.value)).toEqual([
      Gender.FEMALE,
      Gender.MALE,
      Gender.OTHER,
    ]);
  });

  it('labels every gender', () => {
    expect(getGenderLabel(Gender.FEMALE)).toBe('Female');
    expect(getGenderLabel(Gender.MALE)).toBe('Male');
    expect(getGenderLabel(Gender.OTHER)).toBe('Other');
  });
});
