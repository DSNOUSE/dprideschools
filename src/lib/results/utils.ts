/*
 * Shared utility functions for the results feature area.
 *
 * Centralises grade/letter calculations, score formatting,
 * and display‑name helpers so they are consistent across
 * the results page, the student-results page, and future consumers.
 */

import { letterGrade } from "@/lib/grading/scheme";

/**
 * Map a numeric average to a letter grade.
 *
 * Uses the school‑standard boundaries shared across both result pages.
 */
export function calculateGrade(average: number): string {
  return letterGrade(average);
}

/** A result payload is publishable when the term returned subject scores. */
export function resultHasScores(data: { hasResults?: boolean; grades?: unknown[] } | null | undefined): boolean {
  return Boolean(data && data.hasResults !== false && (data.grades?.length ?? 0) > 0);
}

/**
 * Pick a term from a newest-first list of subject counts.
 * A later term with one score must not hide an earlier term that has the class set.
 * When two terms have the same number of scores, the newer one wins.
 */
export function richerTermIndex(scoreCountsNewestFirst: number[]): number {
  let chosen = -1;
  let most = 0;
  scoreCountsNewestFirst.forEach((count, index) => {
    if (count > most) {
      most = count;
      chosen = index;
    }
  });
  return chosen;
}

/**
 * Return Tailwind CSS colour classes for a letter grade (outline only).
 */
export function getGradeColor(grade: string): string {
  switch (grade) {
    case "A":
      return "text-green-600 border-green-600";
    case "B":
      return "text-blue-600 border-blue-600";
    case "C":
      return "text-yellow-600 border-yellow-600";
    case "D":
      return "text-orange-600 border-orange-600";
    default:
      return "text-red-600 border-red-600";
  }
}

/**
 * Build a student's display name from their name parts.
 */
export function formatStudentName(
  firstName: string,
  middleName?: string | null,
  lastName?: string,
): string {
  return [firstName, middleName, lastName].filter(Boolean).join(" ");
}

/**
 * Line shown under a result comment: full name when set, else staff ID, else a generic label.
 */
export function formatCommentAttribution(author: {
  name: string | null;
  teacherId: string | null;
}): string {
  const trimmed = author.name?.trim();
  if (trimmed) return trimmed;
  if (author.teacherId?.trim()) return "Staff ID: " + author.teacherId.trim();
  return "Teacher";
}
