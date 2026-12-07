import { databaseUrl } from '@/lib/database-url';
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createAuditLog, logTeacherActivity, extractRequestInfo, extractTeacherInfo } from '@/lib/audit/service';
import { updateClassPositions } from '@/lib/results/positions';
import { z } from 'zod';
import { ASSESSMENT_SCHEME } from '@/lib/grading/scheme';
import { assertSubjectOffered, SubjectNotOfferedError } from '@/lib/academics/curriculum';

const schemeByName = (name: 'CA 1' | 'CA 2' | 'Exam') => {
  const item = ASSESSMENT_SCHEME.find((entry) => entry.name === name);
  if (!item) throw new Error(`Missing assessment scheme for ${name}`);
  return item;
};

const CA1_MAX = schemeByName('CA 1').maxScore;
const CA2_MAX = schemeByName('CA 2').maxScore;
const EXAM_MAX = schemeByName('Exam').maxScore;

export const dynamic = 'force-dynamic';

// FIX-004: Validation schemas for grade entry
const gradeEntrySchema = z.object({
  studentId: z.string().min(1, 'Student ID required'),
  subjectId: z.number().int().positive('Subject ID must be positive'),
  firstScore: z
    .number()
    .min(0, 'CA1 must be 0 or higher')
    .max(CA1_MAX, `CA1 cannot exceed ${CA1_MAX}`)
    .nullable()
    .optional(),
  secondScore: z
    .number()
    .min(0, 'CA2 must be 0 or higher')
    .max(CA2_MAX, `CA2 cannot exceed ${CA2_MAX}`)
    .nullable()
    .optional(),
  fourthScore: z
    .number()
    .min(0, 'Exam must be 0 or higher')
    .max(EXAM_MAX, `Exam cannot exceed ${EXAM_MAX}`)
    .nullable()
    .optional(),
});

const batchGradesSchema = z.object({
  classId: z.number().int().positive('Class ID must be positive'),
  sessionId: z.number().int().positive('Session ID must be positive'),
  termId: z.number().int().positive('Term ID must be positive'),
  grades: z.array(gradeEntrySchema).min(1, 'At least one grade required'),
});

function toNumber(value: unknown): number {
  if (value == null || value === '') return 0;
  return typeof value === 'number' ? value : Number(value);
}

type GradeBand = { minScore: number; maxScore: number; grade: string };

function fallbackGradeLabel(percentage: number): string {
  if (percentage >= 70) return 'A';
  if (percentage >= 60) return 'B';
  if (percentage >= 50) return 'C';
  if (percentage >= 45) return 'D';
  if (percentage >= 40) return 'E';
  return 'F';
}

function labelFromBands(bands: GradeBand[], percentage: number): string {
  const band = bands.find(
    (entry) => percentage >= entry.minScore && percentage <= entry.maxScore
  );
  return band?.grade || fallbackGradeLabel(percentage);
}

async function loadGradeBands(): Promise<GradeBand[]> {
  try {
    const scale = await prisma.gradingScale.findFirst({
      where: { isDefault: true },
      include: { bands: true },
    });
    if (!scale || scale.bands.length === 0) return [];
    return scale.bands.map((band) => ({
      minScore: Number(band.minScore),
      maxScore: Number(band.maxScore),
      grade: band.grade,
    }));
  } catch (error) {
    console.error('Error fetching grading scale:', error);
    return [];
  }
}

async function ensureTeacherRecord(userId: string, fallbackName?: string | null, staffNumber?: string | null) {
  const existing = await prisma.teacher.findUnique({ where: { userId } });
  if (existing) return existing;

  return prisma.teacher.create({
    data: {
      userId,
      fullName: fallbackName || 'Teacher',
      staffNumber: staffNumber || null,
    },
  });
}

async function ensureOffering(subjectId: number, classId: number, sessionId: number) {
  await assertSubjectOffered(prisma, subjectId, classId);
  return prisma.subjectOffering.upsert({
    where: {
      subjectId_classId_sessionId: { subjectId, classId, sessionId },
    },
    update: { isActive: true },
    create: {
      subjectId,
      classId,
      sessionId,
      isCompulsory: true,
      isActive: true,
    },
  });
}

// FIX-005: Transactional helper for offering operations
async function ensureOfferingTx(
  tx: any,
  subjectId: number,
  classId: number,
  sessionId: number
) {
  await assertSubjectOffered(tx, subjectId, classId);
  return tx.subjectOffering.upsert({
    where: {
      subjectId_classId_sessionId: { subjectId, classId, sessionId },
    },
    update: { isActive: true },
    create: {
      subjectId,
      classId,
      sessionId,
      isCompulsory: true,
      isActive: true,
    },
  });
}

async function ensureAssessment(
  offeringId: number,
  termId: number,
  name: 'CA 1' | 'CA 2' | 'Exam',
  teacherId?: string | null
) {
  const type = name === 'Exam' ? 'EXAM' : 'CA';
  const { maxScore, order } = schemeByName(name);

  return prisma.assessment.upsert({
    where: {
      offeringId_termId_name: { offeringId, termId, name },
    },
    update: {
      teacherId: teacherId || undefined,
      type,
      valueType: 'NUMERIC',
      maxScore,
      weight: maxScore,
      order,
    },
    create: {
      offeringId,
      termId,
      teacherId: teacherId || null,
      name,
      type,
      valueType: 'NUMERIC',
      maxScore,
      weight: maxScore,
      order,
    },
  });
}

// FIX-005: Transactional helper for assessment operations
async function ensureAssessmentTx(
  tx: any,
  offeringId: number,
  termId: number,
  name: 'CA 1' | 'CA 2' | 'Exam',
  maxScore: number,
  order: number,
  teacherId?: string | null
) {
  const type = name === 'Exam' ? 'EXAM' : 'CA';

  return tx.assessment.upsert({
    where: {
      offeringId_termId_name: { offeringId, termId, name },
    },
    update: {
      teacherId: teacherId || undefined,
      type,
      valueType: 'NUMERIC',
      maxScore,
      weight: maxScore,
      order,
    },
    create: {
      offeringId,
      termId,
      teacherId: teacherId || null,
      name,
      type,
      valueType: 'NUMERIC',
      maxScore,
      weight: maxScore,
      order,
    },
  });
}

export async function GET(request: NextRequest) {
  if (!databaseUrl()) {
    return NextResponse.json({ error: 'Database not available' }, { status: 503 });
  }

  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const roles = (session.user as any)?.roles as string[] | undefined;
    if (!roles?.includes('Administrator') && !roles?.includes('Teacher')) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const classId = searchParams.get('classId');
    const sessionId = searchParams.get('sessionId');
    const termId = searchParams.get('termId');
    const subjectId = searchParams.get('subjectId');

    const whereClause: any = {};
    if (classId) whereClause.classId = parseInt(classId);
    if (sessionId) whereClause.sessionId = parseInt(sessionId);
    if (termId) whereClause.termId = parseInt(termId);
    if (subjectId) whereClause.subjectId = parseInt(subjectId);

    const subjectResults = await prisma.subjectResult.findMany({
      where: whereClause,
      include: {
        student: true,
        subject: true,
        class: true,
        term: true,
        session: true,
        teacher: true,
      },
      orderBy: [
        { student: { lastName: 'asc' } },
        { student: { firstName: 'asc' } },
      ],
    });

    // Shape response like legacy Grade rows for existing UI compatibility
    const grades = await Promise.all(
      subjectResults.map(async (sr) => {
        const assessments = await prisma.assessment.findMany({
          where: {
            termId: sr.termId,
            offering: {
              subjectId: sr.subjectId,
              classId: sr.classId,
              sessionId: sr.sessionId,
            },
          },
          include: {
            scores: { where: { studentId: sr.studentId } },
          },
        });

        const byName = Object.fromEntries(
          assessments.map((a) => [a.name, a.scores[0]?.numericScore != null ? Number(a.scores[0].numericScore) : null])
        );

        return {
          id: sr.id,
          studentId: sr.studentId,
          subjectId: sr.subjectId,
          classId: sr.classId,
          termId: sr.termId,
          sessionId: sr.sessionId,
          firstScore: byName['CA 1'] ?? null,
          secondScore: byName['CA 2'] ?? null,
          fourthScore: byName['Exam'] ?? null,
          average: sr.totalScore != null ? Number(sr.totalScore) : Number(sr.percentage ?? 0),
          teacherId: sr.teacher?.userId ?? null,
          student: sr.student,
          subject: sr.subject,
          class: sr.class,
          term: sr.term,
          session: sr.session,
        };
      })
    );

    return NextResponse.json(grades);
  } catch (error) {
    console.error('Error fetching grades:', error);
    return NextResponse.json({ error: 'Failed to fetch grades' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!databaseUrl()) {
    return NextResponse.json({ error: 'Database not available' }, { status: 503 });
  }

  const startTime = Date.now();

  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const roles = (session.user as any)?.roles as string[] | undefined;
    if (!roles?.includes('Administrator') && !roles?.includes('Teacher')) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    const body = await request.json();

    // FIX-004: Validate input with Zod schemas
    let validatedData: z.infer<typeof batchGradesSchema>;
    try {
      validatedData = batchGradesSchema.parse(body);
    } catch (validationError) {
      if (validationError instanceof z.ZodError) {
        return NextResponse.json(
          { error: 'Validation failed', details: validationError.flatten() },
          { status: 400 }
        );
      }
      throw validationError;
    }

    const { classId, sessionId, termId, grades } = validatedData;

    const requestInfo = extractRequestInfo(request, session);
    const batchId = `batch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const userId = (session.user as any)?.id || 'unknown';
    const userName = (session.user as any)?.name || 'Unknown';
    const userEmail = (session.user as any)?.email || 'unknown@example.com';
    const teacherInfo = extractTeacherInfo(session);

    let teacherRecord = null as Awaited<ReturnType<typeof ensureTeacherRecord>> | null;
    if (userId !== 'unknown') {
      teacherRecord = await ensureTeacherRecord(userId, userName, teacherInfo.teacherId);
    }

    const gradeBands = await loadGradeBands();

    const upsertScore = async (
      tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
      assessmentId: string,
      studentId: string,
      value: number | null
    ) => {
      if (value == null) {
        await tx.assessmentScore.deleteMany({ where: { assessmentId, studentId } });
        return;
      }
      await tx.assessmentScore.upsert({
        where: { assessmentId_studentId: { assessmentId, studentId } },
        update: { numericScore: value },
        create: { assessmentId, studentId, numericScore: value },
      });
    };

    // One transaction for the grade rows. Subject setup is done once per subject,
    // and audit writes happen after commit so they do not hold the transaction open.
    const results = await prisma.$transaction(
      async (tx) => {
        const batchResults: Array<{
          id: string;
          created: boolean;
          oldValues?: { totalScore: unknown; percentage: unknown; grade: string | null };
          newValues: Record<string, unknown>;
        }> = [];
        const preparedSubjects = new Map<number, { ca1Id: string; ca2Id: string; examId: string }>();

        for (const gradeData of grades) {
          const { studentId, subjectId, firstScore, secondScore, fourthScore } = gradeData;
          const ca1 = firstScore == null ? null : toNumber(firstScore);
          const ca2 = secondScore == null ? null : toNumber(secondScore);
          const exam = fourthScore == null ? null : toNumber(fourthScore);
          const scores = [ca1, ca2, exam].filter((score): score is number => score != null);
          const average = scores.length > 0 ? scores.reduce((sum, score) => sum + score, 0) : 0;

          let prepared = preparedSubjects.get(subjectId);
          if (!prepared) {
            const offering = await ensureOfferingTx(tx, subjectId, classId, sessionId);
            const a1 = await ensureAssessmentTx(tx, offering.id, termId, 'CA 1', CA1_MAX, schemeByName('CA 1').order, teacherRecord?.id);
            const a2 = await ensureAssessmentTx(tx, offering.id, termId, 'CA 2', CA2_MAX, schemeByName('CA 2').order, teacherRecord?.id);
            const aExam = await ensureAssessmentTx(tx, offering.id, termId, 'Exam', EXAM_MAX, schemeByName('Exam').order, teacherRecord?.id);
            prepared = { ca1Id: a1.id, ca2Id: a2.id, examId: aExam.id };
            preparedSubjects.set(subjectId, prepared);
          }

          const existing = await tx.subjectResult.findUnique({
            where: {
              studentId_subjectId_termId: { studentId, subjectId, termId },
            },
          });

          await upsertScore(tx, prepared.ca1Id, studentId, ca1);
          await upsertScore(tx, prepared.ca2Id, studentId, ca2);
          await upsertScore(tx, prepared.examId, studentId, exam);

          let maxScore = 0;
          if (ca1 != null) maxScore += CA1_MAX;
          if (ca2 != null) maxScore += CA2_MAX;
          if (exam != null) maxScore += EXAM_MAX;
          if (maxScore === 0) maxScore = 100;

          const percentage = maxScore > 0 ? (average / maxScore) * 100 : 0;
          const gradeLabel = labelFromBands(gradeBands, percentage);

          const subjectResult = await tx.subjectResult.upsert({
            where: {
              studentId_subjectId_termId: { studentId, subjectId, termId },
            },
            update: {
              classId,
              sessionId,
              totalScore: average,
              maxScore,
              percentage,
              grade: gradeLabel,
              status: 'DRAFT',
              teacherId: teacherRecord?.id ?? undefined,
            },
            create: {
              studentId,
              subjectId,
              classId,
              termId,
              sessionId,
              totalScore: average,
              maxScore,
              percentage,
              grade: gradeLabel,
              status: 'DRAFT',
              teacherId: teacherRecord?.id ?? null,
            },
          });

          const newValues = {
            studentId,
            subjectId,
            classId,
            termId,
            sessionId,
            firstScore: ca1,
            secondScore: ca2,
            fourthScore: exam,
            average,
            maxScore,
          };

          batchResults.push({
            id: subjectResult.id,
            created: !existing,
            oldValues: existing
              ? {
                  totalScore: existing.totalScore,
                  percentage: existing.percentage,
                  grade: existing.grade,
                }
              : undefined,
            newValues,
          });
        }

        return batchResults;
      },
      { maxWait: 10_000, timeout: 20_000 }
    );

    await Promise.all(results.map((result) => createAuditLog({
      entityType: 'SUBJECT_RESULT',
      entityId: result.id,
      action: result.created ? 'CREATE' : 'UPDATE',
      oldValues: result.oldValues,
      newValues: result.newValues,
      userId,
      userName,
      userEmail,
      userRole: roles?.join(', ') || 'unknown',
      teacherId: teacherRecord?.id,
      teacherFullName: teacherInfo.teacherFullName,
      sessionId: requestInfo.sessionId,
      ipAddress: requestInfo.ipAddress,
      userAgent: requestInfo.userAgent,
      classId,
      studentId: String(result.newValues.studentId),
      subjectId: Number(result.newValues.subjectId),
      termId,
      sessionIdAcademic: sessionId,
      source: 'WEB',
      batchId,
      notes: `Grade ${result.created ? 'created' : 'updated'} for student ${result.newValues.studentId}, subject ${result.newValues.subjectId}`,
    })));

    await updateResultSummaries(classId, sessionId, termId);

    try {
      await updateClassPositions({ classId, sessionId, termId });
    } catch (positionError) {
      console.error('Error recalculating class positions:', positionError);
    }

    const duration = Date.now() - startTime;
    await logTeacherActivity({
      userId,
      action: 'GRADE_ENTRY',
      resourceType: 'GRADES',
      resourceId: batchId,
      details: { classId, sessionId, termId, gradesCount: grades.length, batchId },
      teacherId: teacherRecord?.id,
      teacherFullName: teacherInfo.teacherFullName,
      duration,
      recordsAffected: grades.length,
      ipAddress: requestInfo.ipAddress,
      userAgent: requestInfo.userAgent,
      sessionId: requestInfo.sessionId,
      classId,
      termId,
      sessionIdAcademic: sessionId,
    });

    return NextResponse.json({
      message: 'Grades saved successfully',
      count: results.length,
      batchId,
    });
  } catch (error) {
    if (error instanceof SubjectNotOfferedError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error('Error saving grades:', error);
    return NextResponse.json(
      { error: 'Failed to save grades', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

async function updateResultSummaries(classId: number, sessionId: number, termId: number) {
  try {
    const enrollments = await prisma.enrollment.findMany({
      where: { classId, sessionId, status: 'ACTIVE' },
      select: { studentId: true },
    });

    for (const { studentId } of enrollments) {
      const subjectResults = await prisma.subjectResult.findMany({
        where: { studentId, classId, termId, sessionId },
      });
      if (subjectResults.length === 0) continue;

      // FIX-013: Include zero scores in average calculation
      const totalScore = subjectResults.reduce((sum, row) => sum + Number(row.totalScore ?? row.percentage ?? 0), 0);
      const average = totalScore / subjectResults.length;
      const maxScore = subjectResults.length * 100;

      await prisma.termResult.upsert({
        where: {
          studentId_termId: { studentId, termId },
        },
        update: {
          classId,
          sessionId,
          average,
          totalScore,
          maxScore,
          status: 'DRAFT',
        },
        create: {
          studentId,
          classId,
          termId,
          sessionId,
          average,
          totalScore,
          maxScore,
          status: 'DRAFT',
        },
      });
    }
  } catch (error) {
    console.error('Error updating result summaries:', error);
  }
}
