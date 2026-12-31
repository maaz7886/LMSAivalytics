import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAdminRequest } from '@/lib/auth/serverAuth';

function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

interface MilestonePayload {
  id?: string;
  title: string;
  description?: string;
}

function normalizeMilestones(milestones: unknown): MilestonePayload[] {
  if (!Array.isArray(milestones)) return [];
  return milestones
    .map((m) => {
      const item = m as Record<string, unknown>;
      return {
        id: typeof item?.id === 'string' ? item.id : undefined,
        title: typeof item?.title === 'string' ? item.title.trim() : '',
        description: typeof item?.description === 'string' ? item.description.trim() : '',
      };
    })
    .filter((m) => m.title.length > 0);
}

const ALLOWED_EVALUATION_STATUSES = new Set([
  'PENDING_REVIEW',
  'APPROVED',
  'COMPLETED',
  'REVISION_REQUESTED',
  'EXCELLENT',
]);

/**
 * POST /api/admin/projects
 * Atomically creates a flat Project (with optional ProjectMilestones).
 */
export async function POST(req: NextRequest) {
  try {
    const authCheck = await verifyAdminRequest(req);
    if (!authCheck.authorized) {
      return NextResponse.json(
        { success: false, error: authCheck.error },
        { status: authCheck.status }
      );
    }

    const body = (await req.json()) as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const rawLabUrl = typeof body.labUrl === 'string' ? body.labUrl.trim() : '';
    const deadline = typeof body.deadline === 'string' ? body.deadline.trim() : '';
    const maxPoints =
      typeof body.maxPoints === 'number' && Number.isFinite(body.maxPoints)
        ? Math.max(1, Math.round(body.maxPoints))
        : 100;
    const allowedFormats = Array.isArray(body.allowedFormats)
      ? body.allowedFormats.filter((f): f is string => typeof f === 'string')
      : ['pdf', 'link'];
    const guidelines = Array.isArray(body.guidelines)
      ? body.guidelines.filter((g): g is string => typeof g === 'string' && g.trim().length > 0)
      : [];
    const milestones = normalizeMilestones(body.milestones);

    if (!title) {
      return NextResponse.json(
        { success: false, error: 'Project title is required.' },
        { status: 400 }
      );
    }

    if (rawLabUrl && !isValidHttpUrl(rawLabUrl)) {
      return NextResponse.json(
        { success: false, error: 'Simulator Lab URL must start with http:// or https://.' },
        { status: 400 }
      );
    }

    const createdProject = await prisma.$transaction(async (tx) => {
      const agg = await tx.projectSubpart.aggregate({ _max: { order: true } });
      const nextOrder = (agg._max.order ?? 0) + 1;
      const subpartCode = `P-${nextOrder}`;

      return tx.projectSubpart.create({
        data: {
          subpartCode,
          title,
          description,
          labUrl: rawLabUrl || null,
          deadline,
          allowedFormats,
          maxPoints,
          guidelines,
          order: nextOrder,
          ...(milestones.length > 0
            ? {
                milestones: {
                  create: milestones.map((m, idx) => ({
                    title: m.title,
                    description: m.description || '',
                    order: idx + 1,
                  })),
                },
              }
            : {}),
        },
        include: {
          milestones: {
            orderBy: { order: 'asc' },
          },
        },
      });
    });

    return NextResponse.json({ success: true, project: createdProject }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create project.';
    console.error('POST /api/admin/projects error:', err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

/**
 * PATCH /api/admin/projects
 * Updates a Project (details, labUrl, deadline, milestones) or evaluates a learner's project entry.
 */
export async function PATCH(req: NextRequest) {
  try {
    const authCheck = await verifyAdminRequest(req);
    if (!authCheck.authorized) {
      return NextResponse.json(
        { success: false, error: authCheck.error },
        { status: authCheck.status }
      );
    }

    const body = (await req.json()) as Record<string, unknown>;
    const action = typeof body?.action === 'string' ? body.action : 'update_project';

    if (action === 'evaluate_project') {
      const submissionId = typeof body.submissionId === 'string' ? body.submissionId.trim() : '';
      const status = typeof body.status === 'string' ? body.status.trim().toUpperCase() : '';
      if (!submissionId || !ALLOWED_EVALUATION_STATUSES.has(status)) {
        return NextResponse.json(
          { success: false, error: 'Valid submissionId and status are required.' },
          { status: 400 }
        );
      }

      const updatedSubmission = await prisma.projectSubmission.update({
        where: { id: submissionId },
        data: {
          status,
          evaluatorRemarks: typeof body.remarks === 'string' ? body.remarks.trim() : '',
          ...(typeof body.score === 'number' && Number.isFinite(body.score)
            ? { score: body.score }
            : {}),
          evaluatorName:
            typeof body.evaluatorName === 'string' && body.evaluatorName.trim()
              ? body.evaluatorName.trim()
              : 'Lead Course Evaluator',
          evaluatedAt: new Date(),
        },
      });

      return NextResponse.json({ success: true, submission: updatedSubmission });
    }

    if (action === 'update_deadline') {
      const projectId = typeof body.projectId === 'string' ? body.projectId.trim() : '';
      const deadline = typeof body.deadline === 'string' ? body.deadline.trim() : '';
      if (!projectId || !deadline) {
        return NextResponse.json(
          { success: false, error: 'projectId and deadline are required.' },
          { status: 400 }
        );
      }

      const updated = await prisma.projectSubpart.update({
        where: { id: projectId },
        data: { deadline },
      });
      return NextResponse.json({ success: true, project: updated });
    }

    // update_project
    const projectId = typeof body.projectId === 'string' ? body.projectId.trim() : '';
    if (!projectId) {
      return NextResponse.json(
        { success: false, error: 'projectId is required.' },
        { status: 400 }
      );
    }

    const rawLabUrl =
      body.labUrl === null
        ? null
        : typeof body.labUrl === 'string'
        ? body.labUrl.trim() || null
        : undefined;

    if (typeof rawLabUrl === 'string' && !isValidHttpUrl(rawLabUrl)) {
      return NextResponse.json(
        { success: false, error: 'Simulator Lab URL must start with http:// or https://.' },
        { status: 400 }
      );
    }

    const hasMilestonesField = Array.isArray(body.milestones);
    const incomingMilestones = hasMilestonesField ? normalizeMilestones(body.milestones) : [];

    const updatedProject = await prisma.$transaction(async (tx) => {
      const updateData: {
        title?: string;
        description?: string;
        labUrl?: string | null;
        deadline?: string;
      } = {};
      if (typeof body.title === 'string' && body.title.trim()) {
        updateData.title = body.title.trim();
      }
      if (typeof body.description === 'string') {
        updateData.description = body.description.trim();
      }
      if (rawLabUrl !== undefined) {
        updateData.labUrl = rawLabUrl;
      }
      if (typeof body.deadline === 'string') {
        updateData.deadline = body.deadline.trim();
      }

      if (Object.keys(updateData).length > 0) {
        await tx.projectSubpart.update({
          where: { id: projectId },
          data: updateData,
        });
      }

      if (hasMilestonesField) {
        const existing = await tx.projectMilestone.findMany({
          where: { subpartId: projectId },
          select: { id: true },
        });
        const existingIds = new Set(existing.map((e) => e.id));

        const keptIds = new Set(
          incomingMilestones
            .map((m) => m.id)
            .filter((id): id is string => Boolean(id && existingIds.has(id)))
        );

        const toDelete = existing.filter((e) => !keptIds.has(e.id)).map((e) => e.id);
        if (toDelete.length > 0) {
          await tx.projectMilestone.deleteMany({
            where: { id: { in: toDelete }, subpartId: projectId },
          });
        }

        for (let idx = 0; idx < incomingMilestones.length; idx++) {
          const item = incomingMilestones[idx];
          if (item.id && existingIds.has(item.id)) {
            await tx.projectMilestone.update({
              where: { id: item.id },
              data: {
                title: item.title,
                description: item.description || '',
                order: idx + 1,
              },
            });
          } else {
            await tx.projectMilestone.create({
              data: {
                subpartId: projectId,
                title: item.title,
                description: item.description || '',
                order: idx + 1,
              },
            });
          }
        }
      }

      return tx.projectSubpart.findUniqueOrThrow({
        where: { id: projectId },
        include: {
          milestones: { orderBy: { order: 'asc' } },
        },
      });
    });

    return NextResponse.json({ success: true, project: updatedProject });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update project.';
    console.error('PATCH /api/admin/projects error:', err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

/**
 * DELETE /api/admin/projects
 * Deletes a Project (cascading milestones, progress, and learner entries) and renumbers remaining projects.
 */
export async function DELETE(req: NextRequest) {
  try {
    const authCheck = await verifyAdminRequest(req);
    if (!authCheck.authorized) {
      return NextResponse.json(
        { success: false, error: authCheck.error },
        { status: authCheck.status }
      );
    }

    const { searchParams } = new URL(req.url);
    let projectId = searchParams.get('projectId');
    if (!projectId) {
      try {
        const body = (await req.json()) as Record<string, unknown>;
        if (typeof body?.projectId === 'string') projectId = body.projectId;
      } catch {
        // Empty body
      }
    }

    if (!projectId) {
      return NextResponse.json(
        { success: false, error: 'projectId is required.' },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      const target = await tx.projectSubpart.findUnique({ where: { id: projectId } });
      if (!target) return;

      await tx.projectSubpart.delete({ where: { id: projectId } });

      const remaining = await tx.projectSubpart.findMany({ orderBy: { order: 'asc' } });
      for (let idx = 0; idx < remaining.length; idx++) {
        await tx.projectSubpart.update({
          where: { id: remaining[idx].id },
          data: {
            order: idx + 1,
            subpartCode: `P-${idx + 1}`,
          },
        });
      }
    });

    return NextResponse.json({ success: true, deletedProjectId: projectId });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to delete project.';
    console.error('DELETE /api/admin/projects error:', err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
