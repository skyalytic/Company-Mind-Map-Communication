import { NextResponse } from 'next/server';
import { executeInsert, queryOne } from '@/lib/db';
import { getCurrentUserFromRequest } from '@/lib/session';

/**
 * POST /api/chat/group/leave
 * body: { group_id }  当前用户主动退出群聊
 * 权限: 不能退出自己作为 admin 的群 (避免群无 admin); 普通成员可退出
 */
export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    const body = await request.json();
    const { group_id } = body;
    if (!group_id) {
      return NextResponse.json({ success: false, error: '缺少 group_id' }, { status: 400 });
    }

    // 查询当前用户在该群的成员记录
    const member = await queryOne<{ id: number; role: 'admin' | 'member' }>(
      'SELECT id, role FROM chat_group_members WHERE group_id = ? AND user_id = ?',
      [Number(group_id), currentUser.id]
    );
    if (!member) {
      return NextResponse.json({ success: false, error: '您不在此群中' }, { status: 404 });
    }

    // admin 不能退出 (避免群无管理员; 若要退出需先转让或由其他 admin 移除)
    if (member.role === 'admin') {
      return NextResponse.json(
        { success: false, error: '群管理员无法直接退出，请先转让管理员或解散群聊' },
        { status: 400 }
      );
    }

    await executeInsert('DELETE FROM chat_group_members WHERE id = ?', [member.id]);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('POST /api/chat/group/leave error:', err);
    return NextResponse.json({ success: false, error: '退出群聊失败' }, { status: 500 });
  }
}
