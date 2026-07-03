import { NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db';
import { getCurrentUserFromRequest } from '@/lib/session';
import type { Department, User } from '@/lib/types';

/** 权限校验: 只有 hr_head/boss/admin 可以管理部门 */
async function checkPermission(request: Request) {
  const currentUser = await getCurrentUserFromRequest(request);
  if (!currentUser) {
    return { error: NextResponse.json({ success: false, error: '未登录' }, { status: 401 }), user: null };
  }
  if (currentUser.position !== 'hr_head' && currentUser.position !== 'boss' && !currentUser.is_admin) {
    return { error: NextResponse.json({ success: false, error: '无权限' }, { status: 403 }), user: null };
  }
  return { error: null, user: currentUser };
}

/**
 * PUT /api/departments/[id] - 修改部门信息或指定负责人
 * body: { name?, color?, sort_order?, head_id? }
 *   head_id: 指定部门负责人的用户ID (会将该用户设为 dept_head + is_dept_head, 同时清除原负责人标志)
 */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error, user: currentUser } = await checkPermission(request);
    if (error || !currentUser) return error;

    const { id } = await params;
    const deptId = Number(id);

    const existing = await queryOne<Department>(
      'SELECT * FROM departments WHERE id = ?',
      [deptId]
    );
    if (!existing) {
      return NextResponse.json({ success: false, error: '部门不存在' }, { status: 404 });
    }

    const body = await request.json();
    const { name, color, sort_order, head_id } = body;

    // 校验部门名称唯一性
    if (name && name.trim() !== existing.name) {
      const conflict = await queryOne<Department>(
        'SELECT id FROM departments WHERE name = ? AND id != ?',
        [name.trim(), deptId]
      );
      if (conflict) {
        return NextResponse.json({ success: false, error: '该部门名称已存在' }, { status: 400 });
      }
    }

    // 更新部门基本信息
    const updates: string[] = [];
    const sqlParams: (string | number)[] = [];
    if (name !== undefined) { updates.push('name = ?'); sqlParams.push(name.trim()); }
    if (color !== undefined) { updates.push('color = ?'); sqlParams.push(color); }
    if (sort_order !== undefined) { updates.push('sort_order = ?'); sqlParams.push(Number(sort_order)); }

    if (updates.length > 0) {
      sqlParams.push(deptId);
      await query(`UPDATE departments SET ${updates.join(', ')} WHERE id = ?`, sqlParams);
    }

    // 指定部门负责人
    if (head_id !== undefined) {
      const newHeadId = head_id ? Number(head_id) : null;

      if (newHeadId) {
        // 校验新负责人是否属于该部门
        const newHead = await queryOne<User>(
          'SELECT * FROM users WHERE id = ?',
          [newHeadId]
        );
        if (!newHead) {
          return NextResponse.json({ success: false, error: '指定的负责人不存在' }, { status: 400 });
        }
        if (newHead.department_id !== deptId) {
          return NextResponse.json({ success: false, error: '负责人必须是该部门的成员' }, { status: 400 });
        }

        // 清除该部门所有成员的 is_dept_head 标志, 并将原 dept_head 职位降级为 member (保留 hr_head 身份)
        await query(
          `UPDATE users SET is_dept_head = FALSE, position = CASE WHEN position = 'dept_head' THEN 'member' ELSE position END
           WHERE department_id = ? AND is_dept_head = TRUE`,
          [deptId]
        );
        // 设置新负责人: 若新负责人是 hr_head 则保留 hr_head 身份, 否则设为 dept_head
        await query(
          `UPDATE users SET is_dept_head = TRUE, position = CASE WHEN position = 'hr_head' THEN 'hr_head' ELSE 'dept_head' END WHERE id = ?`,
          [newHeadId]
        );
      } else {
        // head_id 为 null/0: 清除负责人, 并将原 dept_head 职位降级为 member (保留 hr_head 身份)
        await query(
          `UPDATE users SET is_dept_head = FALSE, position = CASE WHEN position = 'dept_head' THEN 'member' ELSE position END
           WHERE department_id = ? AND is_dept_head = TRUE`,
          [deptId]
        );
      }
    }

    // 返回更新后的部门(含负责人)
    const updated = await queryOne<Department>(
      'SELECT * FROM departments WHERE id = ?',
      [deptId]
    );
    const head = await queryOne<User>(
      'SELECT id, alias FROM users WHERE department_id = ? AND is_dept_head = TRUE',
      [deptId]
    );

    return NextResponse.json({
      success: true,
      data: { ...updated, head: head ? { id: head.id, alias: head.alias } : null },
    });
  } catch (err) {
    console.error('PUT /api/departments/[id] error:', err);
    return NextResponse.json({ success: false, error: '更新部门失败' }, { status: 500 });
  }
}

/**
 * DELETE /api/departments/[id] - 删除部门
 * 注意: 部门下有成员时不能删除
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error } = await checkPermission(request);
    if (error) return error;

    const { id } = await params;
    const deptId = Number(id);

    const existing = await queryOne<Department>(
      'SELECT * FROM departments WHERE id = ?',
      [deptId]
    );
    if (!existing) {
      return NextResponse.json({ success: false, error: '部门不存在' }, { status: 404 });
    }

    // 检查部门下是否有成员
    const members = await query<User>(
      'SELECT id FROM users WHERE department_id = ?',
      [deptId]
    );
    if (members.length > 0) {
      return NextResponse.json(
        { success: false, error: `该部门下还有 ${members.length} 名成员, 请先转移成员后再删除` },
        { status: 400 }
      );
    }

    await query('DELETE FROM departments WHERE id = ?', [deptId]);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/departments/[id] error:', err);
    return NextResponse.json({ success: false, error: '删除部门失败' }, { status: 500 });
  }
}
