import { prisma } from '@/lib/prisma';
import type { StudentHistoryResponse, SessionHistory, TermHistory, GradeDTO } from './types';
import { calculateGrade } from '@/lib/results/utils';
import { subjectPercentage } from '@/lib/grading/scheme';

function toNumber(value: any): number {
  if (value == null) return 0;
  return typeof value === 'number' ? value : Number(value);
}

export async function getStudentHistory(admissionNo: string): Promise<StudentHistoryResponse> {
  const student = await prisma.student.findFirst({
    where: { admissionNo: { equals: admissionNo, mode: 'insensitive' } },
    include: {
      enrollments: {
        include: {
          session: true,
          class: true,
        },
        orderBy: { enrolledAt: 'desc' },
      },
    },
  });

  if (!student) {
    throw new Error('Student not found');
  }

  const sessions: SessionHistory[] = [];

  for (const enrollment of student.enrollments) {
    const terms = await prisma.term.findMany({
      where: { sessionId: enrollment.sessionId },
      orderBy: { order: 'asc' },
    });

    const termHistories: TermHistory[] = [];

    for (const term of terms) {
      const [subjectResults, termResult, report, assessments] = await Promise.all([
        prisma.subjectResult.findMany({
          where: {
            studentId: student.id,
            termId: term.id,
            sessionId: enrollment.sessionId,
            classId: enrollment.classId,
            // FIX-011: Show DRAFT grades to students, not just PUBLISHED/APPROVED
            status: { not: 'REJECTED' },
          },
          include: {
            subject: { select: { name: true } },
            teacher: { include: { user: { select: { name: true } } } },
          },
        }),
        prisma.termResult.findUnique({
          where: {
            studentId_termId: {
              studentId: student.id,
              termId: term.id,
            },
          },
        }),
        prisma.report.findFirst({
          where: {
            studentId: student.id,
            termId: term.id,
          },
          include: {
            teacher: { include: { user: { select: { name: true } } } },
          },
        }),
        prisma.assessment.findMany({
          where: {
            termId: term.id,
            offering: { classId: enrollment.classId, sessionId: enrollment.sessionId },
          },
          include: {
            scores: { where: { studentId: student.id } },
            offering: { select: { subjectId: true } },
          },
        }),
      ]);

      if (subjectResults.length === 0 && !termResult) {
        continue;
      }

      const componentsBySubject = new Map<number, { ca1?: number; ca2?: number; exam?: number }>();
      for (const assessment of assessments) {
        const score = assessment.scores[0]?.numericScore;
        if (score == null) continue;
        const subjectId = assessment.offering.subjectId;
        const parts = componentsBySubject.get(subjectId) ?? {};
        const value = Number(score);
        if (assessment.name === 'CA 1') parts.ca1 = value;
        else if (assessment.name === 'CA 2') parts.ca2 = value;
        else if (assessment.name === 'Exam') parts.exam = value;
        componentsBySubject.set(subjectId, parts);
      }

      const grades: GradeDTO[] = subjectResults.map((sr) => {
        const avg = subjectPercentage(
          toNumber(sr.totalScore),
          componentsBySubject.get(sr.subjectId) ?? {},
          sr.percentage == null ? null : toNumber(sr.percentage),
        );
        return {
          subject: { name: sr.subject.name },
          firstScore: toNumber(sr.totalScore),
          secondScore: null,
          examScore: null,
          average: avg,
          grade: calculateGrade(avg),
        };
      });

      const computedTotal = grades.reduce((sum, grade) => sum + grade.average, 0);
      const computedAverage = grades.length > 0 ? computedTotal / grades.length : 0;

      const resultSummary: TermHistory['result'] = termResult
        ? {
            average: grades.length > 0 ? computedAverage : toNumber(termResult.average),
            totalScore: grades.length > 0 ? computedTotal : toNumber(termResult.totalScore),
            maxScore: toNumber(termResult.maxScore),
            position: termResult.position ?? null,
            comment: termResult.classTeacherRemark ?? report?.teacherRemark ?? null,
            commentAuthor: report?.teacher
              ? {
                  name: report.teacher.fullName ?? report.teacher.user?.name ?? null,
                  teacherId: report.teacher.staffNumber ?? null,
                }
              : null,
            promotionStatus: termResult.promotionStatus ?? null,
          }
        : null;

      termHistories.push({
        term: { id: term.id, name: term.name },
        class: { name: enrollment.class.name },
        grades,
        result: resultSummary,
        reportStatus: report?.status ?? 'DRAFT',
      });
    }

    if (termHistories.length > 0) {
      sessions.push({
        session: { id: enrollment.session.id, name: enrollment.session.name },
        terms: termHistories,
      });
    }
  }

  return {
    student: {
      admissionNo: student.admissionNo,
      firstName: student.firstName,
      lastName: student.lastName,
      middleName: student.middleName,
      sex: student.sex ?? null,
    },
    sessions,
  };
}
