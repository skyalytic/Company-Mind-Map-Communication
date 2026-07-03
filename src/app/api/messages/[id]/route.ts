import { NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db';
import type { Message } from '@/lib/types';
import { getCurrentUserFromRequest } from '@/lib/session';

/**
 * GET /api/messages/[id] - 获取单条消息详情
 * 仅允许消息接收者本人、广播消息的已登录用户、admin/boss 查看
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    const { id } = await params;
    const message = await queryOne<Message>(
      'SELECT * FROM messages WHERE id = ?',
      [Number(id)]
    );
    if (!message) {
      return NextResponse.json(
        { success: false, error: '消息不存在' },
        { status: 404 }
      );
    }

    // 验证访问权限: 接收者本人 / 广播消息 / admin / boss
    if (
      message.user_id !== currentUser.id &&
      message.user_id !== null &&
      !currentUser.is_admin &&
      currentUser.position !== 'boss'
    ) {
      return NextResponse.json(
        { success: false, error: '无权限查看该消息' },
        { status: 403 }
      );
    }
    return NextResponse.json({ success: true, data: message });
  } catch (err) {
    console.error('GET /api/messages/[id] error:', err);
    return NextResponse.json(
      { success: false, error: '获取消息失败' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/messages/[id] - 更新消息状态(标记已读/未读)
 * body: { read_status?, category? }
 * 仅允许消息接收者(user_id 匹配)或广播消息(user_id IS NULL)的已登录用户修改
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { read_status, category } = body;

    const message = await queryOne<Message>(
      'SELECT * FROM messages WHERE id = ?',
      [Number(id)]
    );
    if (!message) {
      return NextResponse.json(
        { success: false, error: '消息不存在' },
        { status: 404 }
      );
    }

    // 只允许消息接收者(user_id 匹配)或广播消息(user_id IS NULL)的已登录用户修改
    if (message.user_id !== currentUser.id && message.user_id !== null) {
      return NextResponse.json(
        { success: false, error: '无权限修改该消息' },
        { status: 403 }
      );
    }

    // 标记已读: read_status=true 且 category 改为 'read'
    // 标记未读: read_status=false 且 category 改为 'unread'
    if (read_status !== undefined) {
      const newCategory = read_status ? 'read' : 'unread';
      await query(
        'UPDATE messages SET read_status = ?, category = ? WHERE id = ?',
        [read_status, newCategory, Number(id)]
      );
    } else if (category !== undefined) {
      await query(
        'UPDATE messages SET category = ?, read_status = ? WHERE id = ?',
        [category, category === 'read', Number(id)]
      );
    }

    const updated = await queryOne<Message>(
      'SELECT * FROM messages WHERE id = ?',
      [Number(id)]
    );
    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    console.error('PATCH /api/messages/[id] error:', err);
    return NextResponse.json(
      { success: false, error: '更新消息状态失败' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/messages/[id] - 删除消息
 * 仅允许消息接收者或 admin/boss 删除(广播消息仅 admin/boss 可删)
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    const { id } = await params;
    const message = await queryOne<Message>(
      'SELECT * FROM messages WHERE id = ?',
      [Number(id)]
    );
    if (!message) {
      return NextResponse.json(
        { success: false, error: '消息不存在' },
        { status: 404 }
      );
    }

    // 只允许消息接收者或 admin/boss 删除
    // 广播消息(user_id IS NULL)无具体接收者, 仅 admin/boss 可删
    const isRecipient = message.user_id === currentUser.id;
    const isPrivileged = currentUser.is_admin || currentUser.position === 'boss';
    if (!isRecipient && !isPrivileged) {
      return NextResponse.json(
        { success: false, error: '无权限删除该消息' },
        { status: 403 }
      );
    }

    await query('DELETE FROM messages WHERE id = ?', [Number(id)]);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/messages/[id] error:', err);
    return NextResponse.json(
      { success: false, error: '删除消息失败' },
      { status: 500 }
    );
  }
}
