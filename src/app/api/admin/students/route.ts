import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { verifyAdminRequest } from '@/lib/auth/serverAuth';

async function deleteSupabaseAuthUser(studentId: string, email?: string | null) {
  if (!supabaseAdmin) return;

  const { error: directErr } = await supabaseAdmin.auth.admin.deleteUser(studentId);
  if (!directErr) return;

  const isNotFound =
    directErr.status === 404 ||
    directErr.message?.toLowerCase().includes('not found');

  if (!isNotFound) {
    throw new Error(`Failed to delete Supabase Auth user: ${directErr.message}`);
  }

  // Fallback: locate matching Auth user by email if User.id and auth.users.id ever diverged
  if (email) {
    const targetEmail = email.toLowerCase().trim();
    let page = 1;
    const perPage = 1000;
    while (page <= 10) {
      const { data: listData, error: listErr } = await supabaseAdmin.auth.admin.listUsers({
        page,
        perPage,
      });
      if (listErr || !listData?.users?.length) break;

      const matched = listData.users.find(
        (u) => u.email?.toLowerCase().trim() === targetEmail
      );
      if (matched) {
        const { error: delByEmailErr } = await supabaseAdmin.auth.admin.deleteUser(matched.id);
        if (delByEmailErr) {
          throw new Error(`Failed to delete Supabase Auth user: ${delByEmailErr.message}`);
        }
        return;
      }

      if (listData.users.length < perPage) break;
      page += 1;
    }
  }
}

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
    let studentId = searchParams.get('id')?.trim() || '';

    if (!studentId) {
      try {
        const body = await req.json();
        studentId = typeof body?.id === 'string' ? body.id.trim() : '';
      } catch {
        // No JSON body provided
      }
    }

    if (!studentId) {
      return NextResponse.json(
        { success: false, error: 'Student ID is required to delete account' },
        { status: 400 }
      );
    }

    if (authCheck.user?.id === studentId) {
      return NextResponse.json(
        { success: false, error: 'You cannot delete your own active administrator account.' },
        { status: 400 }
      );
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: studentId },
      select: { id: true, email: true, role: true },
    });

    if (targetUser?.role === 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Cannot delete an administrator account from the student directory.' },
        { status: 403 }
      );
    }

    const targetEmail = targetUser?.email?.toLowerCase().trim() || null;

    // 1. Delete Supabase Auth account so login & JWT sessions are revoked permanently
    await deleteSupabaseAuthUser(studentId, targetEmail);

    // 2. Remove non-cascading learner records and delete Postgres User (cascades Enrollment, AttendanceRecord, Progress, Tickets, Certificates)
    await Promise.all([
      targetEmail
        ? prisma.quizAttempt.deleteMany({
            where: { studentEmail: { equals: targetEmail, mode: 'insensitive' } },
          })
        : Promise.resolve(),
      prisma.projectSubmission.deleteMany({
        where: targetEmail
          ? { OR: [{ studentId }, { studentEmail: { equals: targetEmail, mode: 'insensitive' } }] }
          : { studentId },
      }),
      prisma.notification.deleteMany({ where: { userId: studentId } }),
    ]);

    try {
      await prisma.user.delete({ where: { id: studentId } });
    } catch (prismaErr: unknown) {
      const code = (prismaErr as { code?: string })?.code;
      if (code !== 'P2025') {
        throw prismaErr;
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Student account and enrollment records permanently deleted.',
      deletedStudentId: studentId,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal Server Error';
    console.error('Delete student account error:', err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
