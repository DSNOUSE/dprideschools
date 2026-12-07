/** @package dpride-school grading contract – single source of truth.
 *  Do not duplicate these values in pages, routes, or utils.
 *  Import from here instead.
 */

export const ASSESSMENT_SCHEME = [
  { key: 'firstScore',   name: 'CA 1',   maxScore: 20, weight: 20, order: 1 },
  { key: 'secondScore',  name: 'CA 2',   maxScore: 20, weight: 20, order: 2 },
  { key: 'examScore',    name: 'Exam',   maxScore: 60, weight: 60, order: 3 },
] as const;

/** Sum of CA1 + CA2 + Exam → percentage out of 100 */
export function computeTotal(scores: { firstScore?: number; secondScore?: number; examScore?: number }): number {
  return (scores.firstScore ?? 0) + (scores.secondScore ?? 0) + (scores.examScore ?? 0);
}

/**
 * Older results stored (CA 1 + CA 2 + Exam) / 3. Those components already add
 * up to a mark out of 100, so the stored figure stays under 40 and every
 * letter becomes F. When the stored total is that mean, use the sum instead.
 * Components that are each already out of 100 sum to more than 100 and are left alone.
 */
export function resolvedSubjectTotal(
  stored: number | null | undefined,
  components: Array<number | null | undefined>,
): number {
  const storedValue = stored == null || !Number.isFinite(Number(stored)) ? 0 : Number(stored);
  const parts = components
    .filter((value): value is number => value != null && Number.isFinite(Number(value)))
    .map((value) => Number(value));
  if (parts.length < 2) return storedValue;

  const sum = parts.reduce((total, value) => total + value, 0);
  if (sum > 100) return storedValue;
  if (Math.abs(storedValue - sum) <= 0.05) return storedValue;

  const mean = sum / parts.length;
  if (Math.abs(storedValue - mean) <= 0.05) {
    return Math.round(sum * 100) / 100;
  }
  return storedValue;
}

type ComponentScores = {
  ca1?: number | null;
  ca2?: number | null;
  exam?: number | null;
};

/**
 * Letter grades are out of 100. CA-only rows store the raw sum (max 40), which
 * is always under the F boundary. Scale that sum by the assessments that were
 * actually entered. A full CA + exam total is already out of 100.
 */
export function subjectPercentage(
  storedTotal: number | null | undefined,
  components: ComponentScores,
  storedPercentage?: number | null,
): number {
  const total = resolvedSubjectTotal(storedTotal, [components.ca1, components.ca2, components.exam]);
  let max = 0;
  if (components.ca1 != null && Number.isFinite(Number(components.ca1))) max += ASSESSMENT_SCHEME[0].maxScore;
  if (components.ca2 != null && Number.isFinite(Number(components.ca2))) max += ASSESSMENT_SCHEME[1].maxScore;
  if (components.exam != null && Number.isFinite(Number(components.exam))) max += ASSESSMENT_SCHEME[2].maxScore;

  if (max > 0 && max < 100) {
    return Math.round((total / max) * 100 * 100) / 100;
  }

  const percentage = storedPercentage == null ? null : Number(storedPercentage);
  if (percentage != null && Number.isFinite(percentage) && percentage > total + 0.05 && percentage <= 100) {
    return Math.round(percentage * 100) / 100;
  }
  return total;
}

/** One canonical scale – use it everywhere (grade boundaries, exports, UI labels). */
export const GRADING_SCALE = {
  A: 80,
  B: 60,
  C: 50,
  D: 40,
  F: 0,
} as const;

/** Convert a numeric percentage (0–100) to a letter grade using GRADING_SCALE. */
export function letterGrade(percentage: number): string {
  if (percentage >= GRADING_SCALE.A) return 'A';
  if (percentage >= GRADING_SCALE.B) return 'B';
  if (percentage >= GRADING_SCALE.C) return 'C';
  if (percentage >= GRADING_SCALE.D) return 'D';
  return 'F';
}