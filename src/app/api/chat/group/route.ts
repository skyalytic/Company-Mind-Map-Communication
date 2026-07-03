import { NextResponse } from 'next/server';
import { query, queryOne, executeInsert } from '@/lib/db';
import type { ChatGroup, ChatGroupMember, User } from '@/lib/types';
import { getCurrentUserFromRequest } from '@/lib/session';

/**
 * GET /api/chat/group
 * 获取全员群 (有且只有一个, 全公司共用, 不区分脑图/部门)
 * - 优先查找 target_type='global' 的群; 找不到则取最早的群并迁移为 global
 * - 不存在则自动创建并拉入全部用户
 * - 当前用户若不在群成员中, 自动加入
 */
export async function GET(request: Request) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    const GROUP_NAME = '全员群';

    // 1. 查找全局群 (target_type='global'); 找不到则取最早的群作为全员群
    let group = await queryOne<ChatGroup>(
      "SELECT * FROM chat_groups WHERE target_type = 'global' ORDER BY id LIMIT 1"
    );
    if (!group) {
      // 取最早的群 (兼容历史数据), 将其迁移为 global
      group = await queryOne<ChatGroup>(
        'SELECT * FROM chat_groups ORDER BY id LIMIT 1'
      );
      if (group) {
        await executeInsert(
          "UPDATE chat_groups SET target_type = 'global', target_id = 0, name = ? WHERE id = ?",
          [GROUP_NAME, group.id]
        );
        group = { ...group, target_type: 'global', target_id: 0, name: GROUP_NAME };
      }
    }

    // 2. 仍不存在, 创建全员群并拉入全部用户
    if (!group) {
      const { insertId } = await executeInsert(
        "INSERT INTO chat_groups (name, target_type, target_id) VALUES (?, 'global', 0)",
        [GROUP_NAME]
      );
      group = await queryOne<ChatGroup>('SELECT * FROM chat_groups WHERE id = ?', [insertId]);
      if (!group) {
        return NextResponse.json({ success: false, error: '创建群失败' }, { status: 500 });
      }

      // 拉入全部用户: 老板和管理员为 admin, 其他为 member
      const users = await query<User>('SELECT id, position, is_admin FROM users', []);
      for (const user of users) {
        const role = user.position === 'boss' || user.is_admin ? 'admin' : 'member';
        await executeInsert(
          'INSERT INTO chat_group_members (group_id, user_id, role) VALUES (?, ?, ?)',
          [group.id, user.id, role]
        );
      }
    } else if (group.name !== GROUP_NAME) {
      // 群名不正确, 自动修正
      await executeInsert('UPDATE chat_groups SET name = ? WHERE id = ?', [GROUP_NAME, group.id]);
      group = { ...group, name: GROUP_NAME };
    }

    // 3. 当前用户若不在群成员中, 自动加入 (兼容后注册的用户)
    let myMember = await queryOne<{ id: number; role: 'admin' | 'member'; last_read_at: string | null }>(
      'SELECT id, role, last_read_at FROM chat_group_members WHERE group_id = ? AND user_id = ?',
      [group.id, currentUser.id]
    );
    if (!myMember) {
      const role = currentUser.position === 'boss' || currentUser.is_admin ? 'admin' : 'member';
      await executeInsert(
        'INSERT INTO chat_group_members (group_id, user_id, role) VALUES (?, ?, ?)',
        [group.id, currentUser.id, role]
      );
      myMember = { id: 0, role, last_read_at: null };
    }

    // 4. 未读消息数 = 最后查看时间之后、非自己发送的消息数
    // last_read_at 为 NULL 时视为全部未读 (用极早时间代替)
    const unreadRes = await query<{ cnt: number }>(
      'SELECT COUNT(*) AS cnt FROM chat_messages WHERE group_id = ? AND user_id != ? AND created_at > COALESCE(?, \'1970-01-01\')',
      [group.id, currentUser.id, myMember.last_read_at]
    );

    return NextResponse.json({
      success: true,
      data: {
        group,
        myRole: myMember.role,
        unreadCount: unreadRes[0]?.cnt || 0,
      },
    });
  } catch (err) {
    console.error('GET /api/chat/group error:', err);
    return NextResponse.json({ success: false, error: '获取群信息失败' }, { status: 500 });
  }
}

/**
 * POST /api/chat/group
 * body: { action: 'mark_read', group_id }  标记当前用户已读 (更新 last_read_at = NOW())
 */
export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    const body = await request.json();
    if (body?.action !== 'mark_read' || !body.group_id) {
      return NextResponse.json({ success: false, error: '参数错误' }, { status: 400 });
    }

    await executeInsert(
      'UPDATE chat_group_members SET last_read_at = NOW() WHERE group_id = ? AND user_id = ?',
      [Number(body.group_id), currentUser.id]
    );
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('POST /api/chat/group error:', err);
    return NextResponse.json({ success: false, error: '标记已读失败' }, { status: 500 });
  }
}

/**
 * PUT /api/chat/group
 * body: { id, name } 修改群名, 仅 admin
 */
export async function PUT(request: Request) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    const body = await request.json();
    const { id, name } = body;
    if (!id || typeof name !== 'string') {
      return NextResponse.json({ success: false, error: '缺少 id/name' }, { status: 400 });
    }

    // sanitize 群名: 去除首尾空白、控制字符、零宽字符, 限制长度 100
    const cleanName = name
      .trim()
      .replace(/[\u0000-\u001F\u007F\u200B-\u200D\uFEFF]/g, '')
      .slice(0, 100);
    if (!cleanName) {
      return NextResponse.json({ success: false, error: '群名不能为空' }, { status: 400 });
    }

    const member = await queryOne<{ role: 'admin' | 'member' }>(
      'SELECT role FROM chat_group_members WHERE group_id = ? AND user_id = ?',
      [Number(id), currentUser.id]
    );
    if (!member || member.role !== 'admin') {
      return NextResponse.json({ success: false, error: '无权限' }, { status: 403 });
    }

    await executeInsert('UPDATE chat_groups SET name = ? WHERE id = ?', [cleanName, Number(id)]);
    const updated = await queryOne<ChatGroup>('SELECT * FROM chat_groups WHERE id = ?', [Number(id)]);
    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    console.error('PUT /api/chat/group error:', err);
    return NextResponse.json({ success: false, error: '更新群名失败' }, { status: 500 });
  }
}
