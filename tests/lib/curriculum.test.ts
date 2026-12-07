import { describe, expect, it } from 'vitest';
import { isSubjectOfferedToClass } from '@/lib/academics/curriculum';

describe('isSubjectOfferedToClass', () => {
  it('keeps Literature, Business Studies, French, and Hausa off Year 2 and Year 5', () => {
    for (const className of ['YEAR 2', 'YEAR 5', 'year 2']) {
      expect(isSubjectOfferedToClass(className, 'Literature')).toBe(false);
      expect(isSubjectOfferedToClass(className, 'Business Studies')).toBe(false);
      expect(isSubjectOfferedToClass(className, 'French')).toBe(false);
      expect(isSubjectOfferedToClass(className, 'Hausa')).toBe(false);
    }
  });

  it('leaves those subjects available to other classes', () => {
    expect(isSubjectOfferedToClass('YEAR 9', 'French')).toBe(true);
    expect(isSubjectOfferedToClass('YEAR 2', 'Mathematics')).toBe(true);
    expect(isSubjectOfferedToClass('YEAR 5', 'English')).toBe(true);
  });
});
