import { NextResponse } from 'next/server';
import { query, queryOne, executeInsert } from '@/lib/db';
import { getCurrentUserFromRequest } from '@/lib/session';
import type { Department, User } from '@/lib/types';

/**
 * GET /api/departments - 获取部门列表(含成员和负责人)
 */
export async function GET() {
  try {
    const departments = await query<Department>(
      'SELECT * FROM departments ORDER BY sort_order, id'
    );

    // 获取所有用户并按部门分组
    const users = await query<User>(
      `SELECT u.id, u.alias, u.phone, u.position, u.department_id, u.avatar_url, u.is_dept_head, u.is_admin, u.must_change_password, u.created_at, d.name AS department_name
       FROM users u
       LEFT JOIN departments d ON u.department_id = d.id
       ORDER BY u.id`
    );

    // 为每个部门附加成员和负责人
    const departmentsWithMembers = departments.map((dept) => {
      const deptUsers = users.filter((u) => u.department_id === dept.id);
      const head = deptUsers.find((u) => u.is_dept_head || u.position === 'dept_head');
      return {
        ...dept,
        head: head ? { id: head.id, alias: head.alias } : null,
        members: deptUsers.map((u) => ({
          ...u,
          role: u.is_dept_head || u.position === 'dept_head' ? '负责人' : undefined,
        })),
      };
    });

    return NextResponse.json({ success: true, data: departmentsWithMembers });
  } catch (err) {
    console.error('GET /api/departments error:', err);
    return NextResponse.json(
      { success: false, error: '获取部门列表失败' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/departments - 新增部门 (仅 hr_head/boss/admin)
 * body: { name, color?, sort_order? }
 */
export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }
    // 权限校验: 只有 hr_head/boss/admin 可以管理部门
    if (currentUser.position !== 'hr_head' && currentUser.position !== 'boss' && !currentUser.is_admin) {
      return NextResponse.json({ success: false, error: '无权限' }, { status: 403 });
    }

    const body = await request.json();
    const { name, color, parent_id, sort_order } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ success: false, error: '部门名称不能为空' }, { status: 400 });
    }

    // 校验部门名称唯一性
    const existing = await queryOne<Department>(
      'SELECT id FROM departments WHERE name = ?',
      [name.trim()]
    );
    if (existing) {
      return NextResponse.json({ success: false, error: '该部门名称已存在' }, { status: 400 });
    }

    const { insertId } = await executeInsert(
      'INSERT INTO departments (name, color, parent_id, sort_order) VALUES (?, ?, ?, ?)',
      [name.trim(), color || '#5b8bfa', parent_id || null, sort_order || 0]
    );

    return NextResponse.json({ success: true, data: { id: insertId } });
  } catch (err) {
    console.error('POST /api/departments error:', err);
    return NextResponse.json({ success: false, error: '新增部门失败' }, { status: 500 });
  }
}
