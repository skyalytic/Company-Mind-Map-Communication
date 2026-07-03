import { NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db';
import type { User } from '@/lib/types';
import { POSITION_LABELS } from '@/lib/types';
import { getCurrentUserFromRequest } from '@/lib/session';

/**
 * GET /api/profile - 获取当前登录用户资料
 */
export async function GET(request: Request) {
  try {
    const user = await getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    const menuItems = buildMenuItems(user);

    return NextResponse.json({
      success: true,
      data: {
        ...user,
        position_label: POSITION_LABELS[user.position],
        menuItems,
      },
    });
  } catch (err) {
    console.error('GET /api/profile error:', err);
    return NextResponse.json(
      { success: false, error: '获取用户资料失败' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/profile - 更新当前用户资料(修改头像/手机号/密码/花名)
 * body: { alias?, phone?, password?, avatar_url? }
 * 注意: 只能修改自己的资料, user_id 从 session 获取
 */
export async function PUT(request: Request) {
  try {
    const user = await getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { alias, phone, password, avatar_url } = body;
    const userId = user.id;

    // 校验手机号唯一性(如果修改了手机号)
    if (phone && phone !== user.phone) {
      const existing = await queryOne<User>(
        'SELECT id FROM users WHERE phone = ? AND id != ?',
        [phone, userId]
      );
      if (existing) {
        return NextResponse.json(
          { success: false, error: '该手机号已被其他用户使用' },
          { status: 400 }
        );
      }
    }

    // 动态构建更新语句
    const updates: string[] = [];
    const params: (string | number | boolean)[] = [];
    if (alias !== undefined) { updates.push('alias = ?'); params.push(alias); }
    if (phone !== undefined) { updates.push('phone = ?'); params.push(phone); }
    if (password !== undefined) {
      updates.push('password = ?');
      params.push(password);
      // 个人中心修改密码后, 清除强制改密码标志
      updates.push('must_change_password = ?');
      params.push(false);
    }
    if (avatar_url !== undefined) { updates.push('avatar_url = ?'); params.push(avatar_url); }

    if (updates.length === 0) {
      return NextResponse.json(
        { success: false, error: '没有需要更新的字段' },
        { status: 400 }
      );
    }

    params.push(userId);
    await query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);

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
    return NextResponse.json({
      success: true,
      data: {
        ...updated,
        position_label: POSITION_LABELS[updated.position],
        menuItems: buildMenuItems(updated),
      },
    });
  } catch (err) {
    console.error('PUT /api/profile error:', err);
    return NextResponse.json(
      { success: false, error: '更新用户资料失败' },
      { status: 500 }
    );
  }
}

/** 根据职位构建菜单项(权限管理基础) */
function buildMenuItems(user: User) {
  const items = [
    { iconType: 'avatar', label: '修改头像' },
    { iconType: 'phone', label: '修改手机号' },
    { iconType: 'password', label: '修改密码' },
  ];

  // hr_head/boss/admin 可见部门管理和人员管理
  if (user.position === 'hr_head' || user.position === 'boss' || user.is_admin) {
    items.push({ iconType: 'departments', label: '部门管理' });
    items.push({ iconType: 'users', label: '人员管理' });
  } else if (user.position === 'hr') {
    // hr 只能看到人员管理(且只能新增)
    items.push({ iconType: 'users', label: '人员管理' });
  }

  items.push({ iconType: 'logout', label: '退出登录' });
  return items;
}
