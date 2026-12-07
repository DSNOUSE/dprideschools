import { describe, expect, it } from 'vitest';
import { letterGrade, resolvedSubjectTotal, subjectPercentage } from '@/lib/grading/scheme';

describe('resolvedSubjectTotal', () => {
  it('replaces a divided average with the sum of marks out of 100', () => {
    expect(resolvedSubjectTotal(21.67, [8, 7, 50])).toBe(65);
    expect(letterGrade(65)).toBe('B');
  });

  it('leaves a total that is already the sum', () => {
    expect(resolvedSubjectTotal(65, [8, 7, 50])).toBe(65);
  });

  it('leaves component scores that are each out of 100', () => {
    expect(resolvedSubjectTotal(80, [75, 80, 85])).toBe(80);
  });

  it('leaves a stored total when component scores are missing', () => {
    expect(resolvedSubjectTotal(72, [null, undefined])).toBe(72);
  });
});

describe('subjectPercentage', () => {
  it('scales CA-only totals to a mark out of 100', () => {
    expect(subjectPercentage(38, { ca1: 18, ca2: 20, exam: null })).toBe(95);
    expect(letterGrade(95)).toBe('A');
  });

  it('keeps a complete CA and exam total', () => {
    expect(subjectPercentage(65, { ca1: 8, ca2: 7, exam: 50 })).toBe(65);
    expect(letterGrade(39)).toBe('F');
  });
});
