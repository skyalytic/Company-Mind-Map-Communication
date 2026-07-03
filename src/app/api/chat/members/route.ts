import { NextResponse } from 'next/server';
import { query, executeInsert } from '@/lib/db';
import type { ChatGroupMember, User } from '@/lib/types';
import { getCurrentUserFromRequest } from '@/lib/session';

/**
 * GET /api/chat/members?group_id=xxx
 * 获取群成员列表
 */
export async function GET(request: Request) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const groupId = searchParams.get('group_id');
    if (!groupId) {
      return NextResponse.json({ success: false, error: '缺少 group_id' }, { status: 400 });
    }

    const members = await query<ChatGroupMember & { alias: string; avatar_url: string | null; position: string; department_id: number | null; department_name: string | null }>(
      `SELECT cgm.*, u.alias, u.avatar_url, u.position, u.department_id, d.name AS department_name
       FROM chat_group_members cgm
       JOIN users u ON cgm.user_id = u.id
       LEFT JOIN departments d ON u.department_id = d.id
       WHERE cgm.group_id = ?
       ORDER BY FIELD(cgm.role, 'admin', 'member'), u.id`,
      [Number(groupId)]
    );

    return NextResponse.json({ success: true, data: members });
  } catch (err) {
    console.error('GET /api/chat/members error:', err);
    return NextResponse.json({ success: false, error: '获取成员失败' }, { status: 500 });
  }
}

/**
 * POST /api/chat/members
 * body: { group_id, user_id } 添加成员
 * 权限: 群admin 或 部门负责人(dept_head/hr_head, 仅本部门)
 */
export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    const body = await request.json();
    const { group_id, user_id } = body;
    if (!group_id || !user_id) {
      return NextResponse.json({ success: false, error: '缺少 group_id/user_id' }, { status: 400 });
    }

    // 权限检查: 群admin 或 部门负责人(仅本部门)
    const adminCheck = await query<{ role: 'admin' | 'member' }[]>(
      'SELECT role FROM chat_group_members WHERE group_id = ? AND user_id = ? AND role = "admin"',
      [Number(group_id), currentUser.id]
    );
    const isGroupAdmin = adminCheck.length > 0;
    const isDeptHead = currentUser.position === 'dept_head' || currentUser.position === 'hr_head';

    if (!isGroupAdmin && !isDeptHead) {
      return NextResponse.json({ success: false, error: '无权限' }, { status: 403 });
    }

    // 部门负责人只能加本部门成员
    if (!isGroupAdmin && isDeptHead) {
      const targetUser = await query<{ department_id: number | null }>(
        'SELECT department_id FROM users WHERE id = ?',
        [Number(user_id)]
      );
      if (targetUser.length === 0 || targetUser[0].department_id !== currentUser.department_id) {
        return NextResponse.json({ success: false, error: '只能添加本部门成员' }, { status: 403 });
      }
    }

    const { insertId } = await executeInsert(
      'INSERT INTO chat_group_members (group_id, user_id, role) VALUES (?, ?, "member")',
      [Number(group_id), Number(user_id)]
    );

    const members = await query<ChatGroupMember & { alias: string; avatar_url: string | null; position: string; department_id: number | null; department_name: string | null }>(
      `SELECT cgm.*, u.alias, u.avatar_url, u.position, u.department_id, d.name AS department_name
       FROM chat_group_members cgm
       JOIN users u ON cgm.user_id = u.id
       LEFT JOIN departments d ON u.department_id = d.id
       WHERE cgm.id = ?`,
      [insertId]
    );

    return NextResponse.json({ success: true, data: members[0] });
  } catch (err) {
    console.error('POST /api/chat/members error:', err);
    return NextResponse.json({ success: false, error: '添加成员失败' }, { status: 500 });
  }
}
