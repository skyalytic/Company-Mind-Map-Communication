﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿import { NextResponse } from 'next/server';
import { query, queryOne, executeInsert } from '@/lib/db';
import type { User } from '@/lib/types';
import { getCurrentUserFromRequest } from '@/lib/session';
import { canManageUsers } from '@/lib/permissions';

/**
 * GET /api/users - 获取用户列表
 * 可选查询参数: department_id, position
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const departmentId = searchParams.get('department_id');
    const position = searchParams.get('position');

    let sql = `
      SELECT u.id, u.alias, u.phone, u.position, u.department_id, u.avatar_url, u.is_dept_head, u.is_admin, u.must_change_password, u.created_at, d.name AS department_name
      FROM users u
      LEFT JOIN departments d ON u.department_id = d.id
      WHERE 1=1
    `;
    const params: (string | number)[] = [];
    if (departmentId) {
      sql += ' AND u.department_id = ?';
      params.push(Number(departmentId));
    }
    if (position) {
      sql += ' AND u.position = ?';
      params.push(position);
    }
    sql += ' ORDER BY u.id';

    const users = await query<User>(sql, params);
    return NextResponse.json({ success: true, data: users });
  } catch (err) {
    console.error('GET /api/users error:', err);
    return NextResponse.json(
      { success: false, error: '获取用户列表失败' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/users - 新增用户(人员管理)
 * body: { alias, phone, position, department_id?, is_admin?, avatar_url? }
 * 密码默认为 123456, 新增用户强制下次登录改密码
 * 注意: 部门负责人(is_dept_head)由部门管理模块指定, 此处不再设置
 */
export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    const perms = canManageUsers(currentUser);
    if (!perms.canAdd) {
      return NextResponse.json(
        { success: false, error: '无权限新增用户' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { alias, phone, position, department_id, is_admin, avatar_url } = body;

    // 人事只能添加成员或人事
    if (currentUser?.position === 'hr' && !['member', 'hr'].includes(position)) {
      return NextResponse.json(
        { success: false, error: '人事只能添加成员或人事' },
        { status: 403 }
      );
    }

    if (!alias || !phone || !position) {
      return NextResponse.json(
        { success: false, error: '缺少必要参数 alias/phone/position' },
        { status: 400 }
      );
    }

    // 校验手机号唯一性
    const existing = await queryOne<User>(
      'SELECT id FROM users WHERE phone = ?',
      [phone]
    );
    if (existing) {
      return NextResponse.json(
        { success: false, error: '该手机号已被注册' },
        { status: 400 }
      );
    }

    // 默认密码 123456, 新增用户强制下次登录改密码
    const defaultPassword = '123456';
    const { insertId } = await executeInsert(
      'INSERT INTO users (alias, phone, password, position, department_id, is_admin, avatar_url, must_change_password) VALUES (?, ?, ?, ?, ?, ?, ?, TRUE)',
      [alias, phone, defaultPassword, position, department_id || null, is_admin ? true : false, avatar_url || null]
    );

    return NextResponse.json({ success: true, data: { id: insertId } });
  } catch (err) {
    console.error('POST /api/users error:', err);
    return NextResponse.json(
      { success: false, error: '新增用户失败' },
      { status: 500 }
    );
  }
}