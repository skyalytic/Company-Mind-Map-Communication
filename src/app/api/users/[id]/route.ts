import { NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db';
import type { User } from '@/lib/types';
import { getCurrentUserFromRequest } from '@/lib/session';
import { canManageUsers } from '@/lib/permissions';

/**
 * GET /api/users/[id] - 获取单个用户详情
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    const perms = canManageUsers(currentUser);
    if (!perms.canAdd) {
      return NextResponse.json(
        { success: false, error: '无权限查看用户' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const user = await queryOne<User>(
      `SELECT u.id, u.alias, u.phone, u.position, u.department_id, u.avatar_url, u.is_dept_head, u.is_admin, u.must_change_password, u.created_at, d.name AS department_name
       FROM users u
       LEFT JOIN departments d ON u.department_id = d.id
       WHERE u.id = ?`,
      [Number(id)]
    );
    if (!user) {
      return NextResponse.json(
        { success: false, error: '用户不存在' },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: user });
  } catch (err) {
    console.error('GET /api/users/[id] error:', err);
    return NextResponse.json(
      { success: false, error: '获取用户失败' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/users/[id] - 更新用户(人员管理)
 * body: { alias?, phone?, password?, position?, department_id?, is_admin?, avatar_url?, reset_password? }
 * reset_password=true: 将密码重置为 123456 并设置 must_change_password=TRUE (仅 admin/boss/hr_head)
 * 注意: is_dept_head 由部门管理模块负责, 此处不再修改
 */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    const perms = canManageUsers(currentUser);
    if (!perms.canEdit) {
      return NextResponse.json(
        { success: false, error: '无权限编辑用户' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const userId = Number(id);
    const body = await request.json();
    const { alias, phone, password, position, department_id, is_admin, avatar_url, reset_password } = body;

    const existing = await queryOne<User>(
      'SELECT * FROM users WHERE id = ?',
      [userId]
    );
    if (!existing) {
      return NextResponse.json(
        { success: false, error: '用户不存在' },
        { status: 404 }
      );
    }

    // 重置密码: 单独处理, 将密码重置为 123456 并强制下次登录改密码
    if (reset_password === true) {
      // 权限检查: 只有 is_admin、boss、hr_head 才能重置密码
      if (!currentUser || (!currentUser.is_admin && currentUser.position !== 'boss' && currentUser.position !== 'hr_head')) {
        return NextResponse.json(
          { success: false, error: '无权限重置密码' },
          { status: 403 }
        );
      }
      await query(
        'UPDATE users SET password = ?, must_change_password = TRUE WHERE id = ?',
        ['123456', userId]
      );
      const resetUpdated = await queryOne<User>(
        `SELECT u.id, u.alias, u.phone, u.position, u.department_id, u.avatar_url,
                u.is_dept_head, u.is_admin, u.must_change_password, u.created_at, u.updated_at,
                d.name AS department_name
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE u.id = ?`,
        [userId]
      );
      if (!resetUpdated) {
        return NextResponse.json({ success: false, error: '用户不存在' }, { status: 404 });
      }
      return NextResponse.json({ success: true, data: resetUpdated });
    }

    // 校验手机号唯一性
    if (phone && phone !== existing.phone) {
      const conflict = await queryOne<User>(
        'SELECT id FROM users WHERE phone = ? AND id != ?',
        [phone, userId]
      );
      if (conflict) {
        return NextResponse.json(
          { success: false, error: '该手机号已被其他用户使用' },
          { status: 400 }
        );
      }
    }

    const updates: string[] = [];
    const sqlParams: (string | number | boolean | null)[] = [];
    if (alias !== undefined) { updates.push('alias = ?'); sqlParams.push(alias); }
    if (phone !== undefined) { updates.push('phone = ?'); sqlParams.push(phone); }
    if (password !== undefined) {
      updates.push('password = ?');
      sqlParams.push(password);
      // 修改密码时强制要求下次登录改密码
      updates.push('must_change_password = ?');
      sqlParams.push(true);
    }
    if (position !== undefined) { updates.push('position = ?'); sqlParams.push(position); }
    if (department_id !== undefined) { updates.push('department_id = ?'); sqlParams.push(department_id === null ? null : Number(department_id)); }
    if (is_admin !== undefined) { updates.push('is_admin = ?'); sqlParams.push(Boolean(is_admin)); }
    if (avatar_url !== undefined) { updates.push('avatar_url = ?'); sqlParams.push(avatar_url); }

    if (updates.length === 0) {
      return NextResponse.json(
        { success: false, error: '没有需要更新的字段' },
        { status: 400 }
      );
    }

    sqlParams.push(userId);
    await query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, sqlParams);

    const updated = await queryOne<User>(
      `SELECT u.id, u.alias, u.phone, u.position, u.department_id, u.avatar_url,
              u.is_dept_head, u.is_admin, u.must_change_password, u.created_at, u.updated_at,
              d.name AS department_name
       FROM users u
       LEFT JOIN departments d ON u.department_id = d.id
       WHERE u.id = ?`,
      [userId]
    );

    if (!updated) {
      return NextResponse.json({ success: false, error: '用户不存在' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    console.error('PUT /api/users/[id] error:', err);
    return NextResponse.json(
      { success: false, error: '更新用户失败' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/users/[id] - 删除用户(人员管理)
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    const perms = canManageUsers(currentUser);
    if (!perms.canDelete) {
      return NextResponse.json(
        { success: false, error: '无权限删除用户' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const userId = Number(id);

    const existing = await queryOne<User>(
      'SELECT id FROM users WHERE id = ?',
      [userId]
    );
    if (!existing) {
      return NextResponse.json(
        { success: false, error: '用户不存在' },
        { status: 404 }
      );
    }

    await query('DELETE FROM users WHERE id = ?', [userId]);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/users/[id] error:', err);
    return NextResponse.json(
      { success: false, error: '删除用户失败' },
      { status: 500 }
    );
  }
}
