import { NextResponse } from 'next/server';
import { query, executeInsert } from '@/lib/db';
import type { Message } from '@/lib/types';
import { getCurrentUserFromRequest } from '@/lib/session';

/**
 * GET /api/messages - 获取消息列表
 * 可选查询参数: category (unread/read)
 * 仅返回当前用户的消息(含广播消息 user_id IS NULL)
 */
export async function GET(request: Request) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');

    let sql = 'SELECT * FROM messages WHERE (user_id = ? OR user_id IS NULL)';
    const params: (string | number)[] = [currentUser.id];
    if (category) {
      sql += ' AND category = ?';
      params.push(category);
    }
    sql += ' ORDER BY created_at DESC, id';

    const messages = await query<Message>(sql, params);
    return NextResponse.json({ success: true, data: messages });
  } catch (err) {
    console.error('GET /api/messages error:', err);
    return NextResponse.json(
      { success: false, error: '获取消息列表失败' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/messages - 新增消息(系统通知)
 * body: { title, preview, content?, time_label, user_id? }
 * 仅 boss/admin 可发送消息
 */
export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    // 只有 boss/admin 才能发送消息(系统通知), 普通用户不能直接发消息
    if (currentUser.position !== 'boss' && !currentUser.is_admin) {
      return NextResponse.json(
        { success: false, error: '无权限发送消息' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { title, preview, content, time_label, user_id } = body;

    if (!title || !preview || !time_label) {
      return NextResponse.json(
        { success: false, error: '缺少必要参数 title/preview/time_label' },
        { status: 400 }
      );
    }

    const { insertId } = await executeInsert(
      `INSERT INTO messages (title, preview, content, time_label, read_status, category, user_id) VALUES (?, ?, ?, ?, FALSE, 'unread', ?)`,
      [title, preview, content || null, time_label, user_id || null]
    );
    const inserted = await query<Message>('SELECT * FROM messages WHERE id = ?', [insertId]);

    return NextResponse.json({ success: true, data: inserted[0] });
  } catch (err) {
    console.error('POST /api/messages error:', err);
    return NextResponse.json(
      { success: false, error: '新增消息失败' },
      { status: 500 }
    );
  }
}
