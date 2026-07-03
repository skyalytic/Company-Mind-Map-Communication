import { NextResponse } from 'next/server';
import { query, executeInsert } from '@/lib/db';
import type { ChatMessage } from '@/lib/types';
import { getCurrentUserFromRequest } from '@/lib/session';

/**
 * GET /api/chat/messages?group_id=xxx
 * 获取群消息列表, 按时间正序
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

    const messages = await query<ChatMessage & { alias: string; avatar_url: string | null }>(
      `SELECT cm.*, u.alias, u.avatar_url
       FROM chat_messages cm
       LEFT JOIN users u ON cm.user_id = u.id
       WHERE cm.group_id = ?
       ORDER BY cm.created_at ASC`,
      [Number(groupId)]
    );

    return NextResponse.json({ success: true, data: messages });
  } catch (err) {
    console.error('GET /api/chat/messages error:', err);
    return NextResponse.json({ success: false, error: '获取消息失败' }, { status: 500 });
  }
}

/**
 * POST /api/chat/messages
 * body: { group_id, content }
 */
export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    const body = await request.json();
    const { group_id, content } = body;
    if (!group_id || !content || !content.trim()) {
      return NextResponse.json({ success: false, error: '缺少 group_id/content' }, { status: 400 });
    }

    const { insertId } = await executeInsert(
      'INSERT INTO chat_messages (group_id, user_id, content) VALUES (?, ?, ?)',
      [Number(group_id), currentUser.id, content.trim()]
    );

    const messages = await query<ChatMessage & { alias: string; avatar_url: string | null }>(
      `SELECT cm.*, u.alias, u.avatar_url
       FROM chat_messages cm
       LEFT JOIN users u ON cm.user_id = u.id
       WHERE cm.id = ?`,
      [insertId]
    );

    return NextResponse.json({ success: true, data: messages[0] });
  } catch (err) {
    console.error('POST /api/chat/messages error:', err);
    return NextResponse.json({ success: false, error: '发送消息失败' }, { status: 500 });
  }
}
