/**
 * Classes that do not take a subject, even when that subject is offered to
 * the rest of primary and secondary. Grade entry and session copy must not
 * recreate these offerings.
 */
export const SUBJECTS_NOT_OFFERED_BY_CLASS: Record<string, readonly string[]> = {
  'YEAR 2': ['Literature', 'Business Studies', 'French', 'Hausa'],
  'YEAR 5': ['Literature', 'Business Studies', 'French', 'Hausa'],
};

export function isSubjectOfferedToClass(
  className: string | null | undefined,
  subjectName: string | null | undefined
): boolean {
  if (!className || !subjectName) return true;
  const blocked = SUBJECTS_NOT_OFFERED_BY_CLASS[className.trim().toUpperCase()];
  if (!blocked) return true;
  const target = subjectName.trim().toLowerCase();
  return !blocked.some((name) => name.toLowerCase() === target);
}

export class SubjectNotOfferedError extends Error {
  constructor(className: string, subjectName: string) {
    super(`${subjectName} is not offered in ${className}`);
    this.name = 'SubjectNotOfferedError';
  }
}

type NamedLookup = {
  subject: {
    findUnique(args: { where: { id: number }; select: { name: true } }): Promise<{ name: string } | null>;
  };
  class: {
    findUnique(args: { where: { id: number }; select: { name: true } }): Promise<{ name: string } | null>;
  };
};

export async function assertSubjectOffered(db: NamedLookup, subjectId: number, classId: number) {
  const [subject, schoolClass] = await Promise.all([
    db.subject.findUnique({ where: { id: subjectId }, select: { name: true } }),
    db.class.findUnique({ where: { id: classId }, select: { name: true } }),
  ]);

  if (subject && schoolClass && !isSubjectOfferedToClass(schoolClass.name, subject.name)) {
    throw new SubjectNotOfferedError(schoolClass.name, subject.name);
  }
}
