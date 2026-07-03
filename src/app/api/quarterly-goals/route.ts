import { NextResponse } from 'next/server';
import { queryOne, executeInsert } from '@/lib/db';
import type { QuarterlyGoal } from '@/lib/types';
import { getCurrentUserFromRequest } from '@/lib/session';
import { canEditMindmap, canEditQuarter } from '@/lib/permissions';

/**
 * POST /api/quarterly-goals - 新建季度目标
 * body: { year, quarter, department_id?, user_id? }
 * 自动创建空的季度目标, 用于季度切换
 */
export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    const body = await request.json();
    const { year, quarter, department_id, user_id } = body;

    if (!year || !quarter) {
      return NextResponse.json(
        { success: false, error: '缺少必要参数 year/quarter' },
        { status: 400 }
      );
    }

    // 权限校验: 需要该脑图的编辑权限才能新建季度
    if (!canEditMindmap(currentUser, department_id || 1, user_id)) {
      return NextResponse.json(
        { success: false, error: '无权限新建季度目标' },
        { status: 403 }
      );
    }

    // 检查是否已存在相同季度目标
    const existing = await queryOne<QuarterlyGoal>(
      `SELECT id FROM quarterly_goals
       WHERE goal_year = ? AND quarter = ?
       AND department_id ${department_id ? '= ?' : 'IS NULL'}
       AND user_id ${user_id ? '= ?' : 'IS NULL'}`,
      department_id && user_id
        ? [year, quarter, department_id, user_id]
        : department_id
        ? [year, quarter, department_id]
        : user_id
        ? [year, quarter, user_id]
        : [year, quarter]
    );

    if (existing) {
      // 已存在, 直接返回
      return NextResponse.json({ success: true, data: { id: existing.id, existed: true } });
    }

    // 生成目标名称
    const deptName = department_id
      ? await queryOne<{ name: string }>('SELECT name FROM departments WHERE id = ?', [department_id])
      : null;
    const userName = user_id
      ? await queryOne<{ alias: string }>('SELECT alias FROM users WHERE id = ?', [user_id])
      : null;
    const name = userName
      ? `${year}${quarter}个人目标`
      : deptName
      ? `${deptName.name}${quarter}目标`
      : `${year}${quarter}目标`;

    // 创建新的季度目标
    const { insertId } = await executeInsert(
      `INSERT INTO quarterly_goals (name, goal_year, quarter, department_id, user_id, progress) VALUES (?, ?, ?, ?, ?, 0)`,
      [name, year, quarter, department_id || null, user_id || null]
    );
    return NextResponse.json({ success: true, data: { id: insertId, existed: false } });
  } catch (err) {
    console.error('POST /api/quarterly-goals error:', err);
    return NextResponse.json(
      { success: false, error: '新建季度目标失败' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/quarterly-goals - 更新季度目标的简要要点
 * body: { id, brief_points }
 */
export async function PUT(request: Request) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    const body = await request.json();
    const { id, brief_points } = body;
    if (!id) {
      return NextResponse.json({ success: false, error: '缺少 id' }, { status: 400 });
    }

    const goal = await queryOne<QuarterlyGoal>(
      'SELECT id, goal_year, quarter, department_id, user_id FROM quarterly_goals WHERE id = ?',
      [Number(id)]
    );
    if (!goal) {
      return NextResponse.json({ success: false, error: '季度目标不存在' }, { status: 404 });
    }

    if (!canEditMindmap(currentUser, goal.department_id || undefined, goal.user_id || undefined)) {
      return NextResponse.json({ success: false, error: '无编辑权限' }, { status: 403 });
    }

    if (!canEditQuarter(currentUser, goal.goal_year, goal.quarter)) {
      return NextResponse.json(
        { success: false, error: '过去/未来季度不可编辑, 仅当前季度可编辑' },
        { status: 403 }
      );
    }

    let normalized: string | null = null;
    if (brief_points !== undefined && brief_points !== null) {
      let arr: string[];
      if (Array.isArray(brief_points)) {
        arr = brief_points;
      } else if (typeof brief_points === 'string') {
        try {
          arr = JSON.parse(brief_points);
        } catch {
          arr = brief_points.split('\n').map(s => s.trim()).filter(Boolean);
        }
      } else {
        return NextResponse.json({ success: false, error: 'brief_points 格式错误' }, { status: 400 });
      }
      if (!Array.isArray(arr) || arr.some(item => typeof item !== 'string')) {
        return NextResponse.json({ success: false, error: 'brief_points 必须是字符串数组' }, { status: 400 });
      }
      normalized = JSON.stringify(arr);
    }

    await executeInsert(
      'UPDATE quarterly_goals SET brief_points = ? WHERE id = ?',
      [normalized, Number(id)]
    );

    return NextResponse.json({ success: true, data: { id, brief_points: normalized } });
  } catch (err) {
    console.error('PUT /api/quarterly-goals error:', err);
    return NextResponse.json(
      { success: false, error: '更新简要要点失败' },
      { status: 500 }
    );
  }
}
