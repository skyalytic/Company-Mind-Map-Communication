import { NextResponse } from 'next/server';
import { query, queryOne, executeInsert } from '@/lib/db';
import type { Comment } from '@/lib/types';
import { getCurrentUserFromRequest } from '@/lib/session';

/**
 * GET /api/comments - 获取评论列表
 * 查询参数: target_type, target_id
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const targetType = searchParams.get('target_type') || 'mindmap';
    const targetId = searchParams.get('target_id');

    let sql = `SELECT c.*, u.alias AS user_alias, u.avatar_url AS user_avatar, u.position AS user_position
               FROM comments c
               LEFT JOIN users u ON c.user_id = u.id
               WHERE c.target_type = ?`;
    const params: (string | number)[] = [targetType];
    if (targetId) {
      sql += ' AND c.target_id = ?';
      params.push(Number(targetId));
    }
    sql += ' ORDER BY c.created_at';

    const comments = await query<Comment>(sql, params);
    return NextResponse.json({ success: true, data: comments });
  } catch (err) {
    console.error('GET /api/comments error:', err);
    return NextResponse.json(
      { success: false, error: '获取评论失败' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/comments - 新增评论
 * body: { target_type, target_id, content }
 * user_id 从 session 中获取
 */
export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { target_type, target_id, content, parent_id } = body;

    if (!target_type || !target_id || !content) {
      return NextResponse.json(
        { success: false, error: '缺少必要参数 target_type/target_id/content' },
        { status: 400 }
      );
    }

    // === 权限校验 ===
    // 老板: 全部可评论/回复
    // 部门负责人/人事负责人: 只能评论/回复自己部门
    // 成员: 不能发起评论; 只能在自己脑图回复老板/负责人的评论
    const goal = await queryOne<{ department_id: number | null; user_id: number | null }>(
      'SELECT department_id, user_id FROM quarterly_goals WHERE id = ?',
      [Number(target_id)]
    );
    if (!goal) {
      return NextResponse.json({ success: false, error: '目标不存在' }, { status: 404 });
    }

    const isBoss = currentUser.position === 'boss';
    const isDeptHead = currentUser.position === 'dept_head' || currentUser.position === 'hr_head';
    const sameDept = goal.department_id === currentUser.department_id;

    let canPost = false;
    if (parent_id) {
      // 回复: 查父评论作者 position
      const parent = await queryOne<{ user_id: number | null }>(
        'SELECT user_id FROM comments WHERE id = ?',
        [Number(parent_id)]
      );
      if (!parent) {
        return NextResponse.json({ success: false, error: '父评论不存在' }, { status: 404 });
      }
      const parentAuthor = parent.user_id
        ? await queryOne<{ position: string }>('SELECT position FROM users WHERE id = ?', [parent.user_id])
        : null;
      const parentIsBossOrHead =
        parentAuthor?.position === 'boss' ||
        parentAuthor?.position === 'dept_head' ||
        parentAuthor?.position === 'hr_head';

      if (isBoss) {
        canPost = true;
      } else if (isDeptHead) {
        canPost = sameDept;
      } else {
        // 成员: 只能在自己脑图回复老板/负责人的评论
        canPost = goal.user_id === currentUser.id && parentIsBossOrHead;
      }
    } else {
      // 发起评论
      if (isBoss) {
        canPost = true;
      } else if (isDeptHead) {
        canPost = sameDept;
      } else {
        canPost = false; // 成员不能发起评论
      }
    }

    if (!canPost) {
      return NextResponse.json(
        { success: false, error: '无权限评论/回复 (老板可评论全部, 部门负责人仅限本部门, 成员仅可回复自己脑图中老板/负责人的评论)' },
        { status: 403 }
      );
    }

    const { insertId } = await executeInsert(
      'INSERT INTO comments (target_type, target_id, user_id, parent_id, content) VALUES (?, ?, ?, ?, ?)',
      [target_type, Number(target_id), currentUser.id, parent_id ? Number(parent_id) : null, content]
    );

    const inserted = await query<Comment>(
      `SELECT c.*, u.alias AS user_alias, u.avatar_url AS user_avatar, u.position AS user_position
       FROM comments c
       LEFT JOIN users u ON c.user_id = u.id
       WHERE c.id = ?`,
      [insertId]
    );

    // 如果是老板评论, 发送通知给对应个人或部门负责人
    if (currentUser.position === 'boss' && inserted.length > 0) {
      try {
        // 获取 target_id 对应的季度目标信息
        const goal = await query<{ id: number; department_id: number; user_id: number | null }>(
          'SELECT id, department_id, user_id FROM quarterly_goals WHERE id = ?',
          [Number(target_id)]
        );
        if (goal.length > 0) {
          let recipientId: number | null = null;
          if (goal[0].user_id) {
            // 个人脑图: 通知该用户
            recipientId = goal[0].user_id;
          } else if (goal[0].department_id) {
            // 部门脑图: 通知部门负责人
            const head = await query<{ id: number }>(
              'SELECT id FROM users WHERE department_id = ? AND is_dept_head = TRUE',
              [goal[0].department_id]
            );
            if (head.length > 0) {
              recipientId = head[0].id;
            }
          }
          if (recipientId && recipientId !== currentUser.id) {
            await query(
              `INSERT INTO messages (title, preview, content, time_label, read_status, category, user_id)
               VALUES (?, ?, ?, ?, FALSE, 'unread', ?)`,
              [
                `${currentUser.alias} 评论了你的脑图`,
                content,
                content,
                '刚刚',
                recipientId,
              ]
            );
          }
        }
      } catch (e) {
        console.error('发送评论通知失败:', e);
      }
    }

    return NextResponse.json({ success: true, data: inserted[0] });
  } catch (err) {
    console.error('POST /api/comments error:', err);
    return NextResponse.json(
      { success: false, error: '新增评论失败' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/comments - 删除评论
 * 查询参数: id
 */
export async function DELETE(request: Request) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!id) {
      return NextResponse.json({ success: false, error: '缺少必要参数 id' }, { status: 400 });
    }
    // 查询评论作者, 仅作者或 boss/admin 可删除
    const comment = await queryOne<{ user_id: number | null }>(
      'SELECT user_id FROM comments WHERE id = ?',
      [id]
    );
    if (!comment) {
      return NextResponse.json({ success: false, error: '评论不存在' }, { status: 404 });
    }
    const canDelete = currentUser.is_admin || currentUser.position === 'boss' || comment.user_id === currentUser.id;
    if (!canDelete) {
      return NextResponse.json({ success: false, error: '无权限删除' }, { status: 403 });
    }
    await query('DELETE FROM comments WHERE id = ?', [id]);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/comments error:', err);
    return NextResponse.json({ success: false, error: '删除评论失败' }, { status: 500 });
  }
}
