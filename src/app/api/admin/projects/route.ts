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

/**
 * POST /api/admin/projects
 * Atomically creates a ProjectModule or a ProjectSubpart (with ProjectMilestones).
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
    const action = body?.action === 'create_module' ? 'create_module' : 'create_subpart';

    if (action === 'create_module') {
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      if (!title) {
        return NextResponse.json(
          { success: false, error: 'Module title is required.' },
          { status: 400 }
        );
      }

      const createdModule = await prisma.$transaction(async (tx) => {
        const agg = await tx.projectModule.aggregate({ _max: { order: true } });
        const nextOrder = (agg._max.order ?? 0) + 1;

        return tx.projectModule.create({
          data: {
            title,
            subtitle: typeof body.subtitle === 'string' ? body.subtitle.trim() : '',
            weeks: typeof body.weeks === 'string' ? body.weeks.trim() : '',
            miniChallenge: typeof body.miniChallenge === 'string' ? body.miniChallenge.trim() : '',
            deliverableBuild:
              typeof body.deliverableBuild === 'string' ? body.deliverableBuild.trim() : '',
            certificationName:
              typeof body.certificationName === 'string' && body.certificationName.trim()
                ? body.certificationName.trim()
                : `${title} Certified`,
            order: nextOrder,
          },
          include: {
            subparts: {
              orderBy: { order: 'asc' },
              include: { milestones: { orderBy: { order: 'asc' } } },
            },
          },
        });
      });

      return NextResponse.json({ success: true, module: createdModule }, { status: 201 });
    }

    // create_subpart
    const moduleId = typeof body.moduleId === 'string' ? body.moduleId.trim() : '';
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

    if (!moduleId || !title) {
      return NextResponse.json(
        { success: false, error: 'moduleId and title are required to add a project.' },
        { status: 400 }
      );
    }

    if (rawLabUrl && !isValidHttpUrl(rawLabUrl)) {
      return NextResponse.json(
        { success: false, error: 'Simulator Lab URL must start with http:// or https://.' },
        { status: 400 }
      );
    }

    const createdSubpart = await prisma.$transaction(async (tx) => {
      const parentModule = await tx.projectModule.findUnique({
        where: { id: moduleId },
        include: {
          subparts: { select: { order: true }, orderBy: { order: 'desc' } },
        },
      });

      if (!parentModule) {
        throw new Error(`MODULE_NOT_FOUND:${moduleId}`);
      }

      const nextOrder =
        parentModule.subparts.length > 0 ? parentModule.subparts[0].order + 1 : 1;
      const subpartCode = `${parentModule.order}.${parentModule.subparts.length + 1}`;

      return tx.projectSubpart.create({
        data: {
          moduleId,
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

    return NextResponse.json({ success: true, subpart: createdSubpart }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to save project record.';
    if (message.startsWith('MODULE_NOT_FOUND:')) {
      return NextResponse.json(
        { success: false, error: 'Selected project module does not exist in database.' },
        { status: 404 }
      );
    }
    console.error('POST /api/admin/projects error:', err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

/**
 * PATCH /api/admin/projects
 * Updates a ProjectSubpart (details, labUrl, deadline, milestones) or evaluates a submission.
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
    const action = typeof body?.action === 'string' ? body.action : 'update_subpart';

    if (action === 'evaluate_submission') {
      const submissionId = typeof body.submissionId === 'string' ? body.submissionId.trim() : '';
      const status = typeof body.status === 'string' ? body.status.trim() : '';
      if (!submissionId || !status) {
        return NextResponse.json(
          { success: false, error: 'submissionId and status are required.' },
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
      const subpartId = typeof body.subpartId === 'string' ? body.subpartId.trim() : '';
      const deadline = typeof body.deadline === 'string' ? body.deadline.trim() : '';
      if (!subpartId || !deadline) {
        return NextResponse.json(
          { success: false, error: 'subpartId and deadline are required.' },
          { status: 400 }
        );
      }

      const updated = await prisma.projectSubpart.update({
        where: { id: subpartId },
        data: { deadline },
      });
      return NextResponse.json({ success: true, subpart: updated });
    }

    // update_subpart
    const subpartId = typeof body.subpartId === 'string' ? body.subpartId.trim() : '';
    if (!subpartId) {
      return NextResponse.json(
        { success: false, error: 'subpartId is required.' },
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

    const updatedSubpart = await prisma.$transaction(async (tx) => {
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
          where: { id: subpartId },
          data: updateData,
        });
      }

      if (hasMilestonesField) {
        const existing = await tx.projectMilestone.findMany({
          where: { subpartId },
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
            where: { id: { in: toDelete }, subpartId },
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
                subpartId,
                title: item.title,
                description: item.description || '',
                order: idx + 1,
              },
            });
          }
        }
      }

      return tx.projectSubpart.findUniqueOrThrow({
        where: { id: subpartId },
        include: {
          milestones: { orderBy: { order: 'asc' } },
        },
      });
    });

    return NextResponse.json({ success: true, subpart: updatedSubpart });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update project record.';
    console.error('PATCH /api/admin/projects error:', err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

/**
 * DELETE /api/admin/projects
 * Deletes a ProjectSubpart (cascading milestones, progress, submissions) and renumbers siblings.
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
    let subpartId = searchParams.get('subpartId');
    if (!subpartId) {
      try {
        const body = (await req.json()) as Record<string, unknown>;
        if (typeof body?.subpartId === 'string') subpartId = body.subpartId;
      } catch {
        // Empty body
      }
    }

    if (!subpartId) {
      return NextResponse.json(
        { success: false, error: 'subpartId is required.' },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      const target = await tx.projectSubpart.findUnique({
        where: { id: subpartId },
        include: { module: { select: { order: true } } },
      });

      if (!target) {
        return;
      }

      await tx.projectSubpart.delete({ where: { id: subpartId } });

      const remaining = await tx.projectSubpart.findMany({
        where: { moduleId: target.moduleId },
        orderBy: { order: 'asc' },
      });

      for (let idx = 0; idx < remaining.length; idx++) {
        await tx.projectSubpart.update({
          where: { id: remaining[idx].id },
          data: {
            order: idx + 1,
            subpartCode: `${target.module.order}.${idx + 1}`,
          },
        });
      }
    });

    return NextResponse.json({ success: true, deletedSubpartId: subpartId });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to delete project subpart.';
    console.error('DELETE /api/admin/projects error:', err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
