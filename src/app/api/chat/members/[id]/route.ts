import { NextResponse } from 'next/server';
import { query, executeInsert } from '@/lib/db';
import { getCurrentUserFromRequest } from '@/lib/session';

/**
 * DELETE /api/chat/members/:id
 * 删除群成员
 * 权限: 群admin 或 部门负责人(dept_head/hr_head, 仅本部门成员)
 */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const currentUser = await getCurrentUserFromRequest(_request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    const { id } = await params;
    const memberId = Number(id);
    if (!memberId) {
      return NextResponse.json({ success: false, error: '无效的成员ID' }, { status: 400 });
    }

    const memberRows = await query<{ group_id: number; user_id: number; department_id: number | null }>(
      `SELECT cgm.group_id, cgm.user_id, u.department_id
       FROM chat_group_members cgm
       JOIN users u ON cgm.user_id = u.id
       WHERE cgm.id = ?`,
      [memberId]
    );
    if (memberRows.length === 0) {
      return NextResponse.json({ success: false, error: '成员不存在' }, { status: 404 });
    }

    const { group_id, user_id, department_id } = memberRows[0];

    // 不能删除自己(避免群无 admin)
    if (user_id === currentUser.id) {
      return NextResponse.json({ success: false, error: '不能删除自己' }, { status: 400 });
    }

    // 权限检查: 群admin 或 部门负责人(仅本部门)
    const adminCheck = await query<{ role: string }[]>(
      'SELECT role FROM chat_group_members WHERE group_id = ? AND user_id = ? AND role = "admin"',
      [group_id, currentUser.id]
    );
    const isGroupAdmin = adminCheck.length > 0;
    const isDeptHead = currentUser.position === 'dept_head' || currentUser.position === 'hr_head';

    if (!isGroupAdmin && !isDeptHead) {
      return NextResponse.json({ success: false, error: '无权限' }, { status: 403 });
    }

    // 部门负责人只能删除本部门成员
    if (!isGroupAdmin && isDeptHead) {
      if (department_id !== currentUser.department_id) {
        return NextResponse.json({ success: false, error: '只能移除本部门成员' }, { status: 403 });
      }
    }

    await executeInsert('DELETE FROM chat_group_members WHERE id = ?', [memberId]);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/chat/members/:id error:', err);
    return NextResponse.json({ success: false, error: '删除成员失败' }, { status: 500 });
  }
}
