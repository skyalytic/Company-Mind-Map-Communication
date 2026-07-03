import { NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db';
import type { DetailPanel, Project, Dimension, QuarterlyGoal } from '@/lib/types';
import { getCurrentUserFromRequest } from '@/lib/session';
import { canEditMindmap, canEditQuarter } from '@/lib/permissions';

/**
 * GET /api/detail-panels - 获取详情面板
 * 查询参数: target_type, target_id
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const targetType = searchParams.get('target_type');
    const targetId = searchParams.get('target_id');

    if (!targetType || !targetId) {
      return NextResponse.json(
        { success: false, error: '缺少必要参数 target_type/target_id' },
        { status: 400 }
      );
    }

    const panel = await queryOne<DetailPanel>(
      'SELECT * FROM detail_panels WHERE target_type = ? AND target_id = ?',
      [targetType, Number(targetId)]
    );

    return NextResponse.json({ success: true, data: panel });
  } catch (err) {
    console.error('GET /api/detail-panels error:', err);
    return NextResponse.json(
      { success: false, error: '获取详情面板失败' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/detail-panels - 更新/创建详情面板(UPSERT)
 * body: { target_type, target_id, title?, content?, progress?, department_id?, user_id? }
 */
export async function PUT(request: Request) {
  try {
    // 权限校验
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    const body = await request.json();
    const { target_type, target_id, title, content, progress, department_id, user_id } = body;

    if (!target_type || !target_id) {
      return NextResponse.json(
        { success: false, error: '缺少必要参数 target_type/target_id' },
        { status: 400 }
      );
    }

    // 根据节点类型查询所属部门, 然后校验权限
    let deptId: number | undefined = department_id;
    // authUserId: 当前节点关联的用户ID(用于个人脑图权限校验)
    let authUserId: number | undefined = user_id;
    if (!deptId) {
      if (target_type === 'quarter') {
        const goal = await queryOne<QuarterlyGoal>('SELECT department_id FROM quarterly_goals WHERE id = ?', [Number(target_id)]);
        deptId = goal?.department_id || undefined;
      } else if (target_type === 'project') {
        const proj = await queryOne<Project>('SELECT department_id FROM projects WHERE id = ?', [Number(target_id)]);
        deptId = proj?.department_id || undefined;
      } else if (target_type === 'dimension') {
        const dim = await queryOne<Dimension>('SELECT project_id FROM dimensions WHERE id = ?', [Number(target_id)]);
        if (dim) {
          const proj = await queryOne<Project>('SELECT department_id FROM projects WHERE id = ?', [dim.project_id]);
          deptId = proj?.department_id || undefined;
        }
      } else if (target_type === 'member') {
        // 查询成员所属部门
        const member = await queryOne<{ department_id: number | null; id: number }>(
          'SELECT id, department_id FROM users WHERE id = ?',
          [target_id]
        );
        if (member) {
          deptId = member.department_id || undefined;
          // member 自己可以编辑自己的职责/卡点
          authUserId = member.id;
        }
      }
    }

    if (!canEditMindmap(currentUser, deptId || 1, authUserId)) {
      return NextResponse.json(
        { success: false, error: '无编辑权限' },
        { status: 403 }
      );
    }

    // 季度权限校验: 非老板/管理员不能编辑过去/未来季度的内容
    let goalYear: number | undefined;
    let goalQuarter: string | undefined;
    if (target_type === 'quarter') {
      const goal = await queryOne<QuarterlyGoal>('SELECT goal_year, quarter FROM quarterly_goals WHERE id = ?', [Number(target_id)]);
      goalYear = goal?.goal_year;
      goalQuarter = goal?.quarter;
    } else if (target_type === 'project') {
      const goal = await queryOne<QuarterlyGoal>('SELECT q.goal_year, q.quarter FROM projects p JOIN quarterly_goals q ON p.quarterly_goal_id = q.id WHERE p.id = ?', [Number(target_id)]);
      goalYear = goal?.goal_year;
      goalQuarter = goal?.quarter;
    } else if (target_type === 'dimension') {
      const goal = await queryOne<QuarterlyGoal>('SELECT q.goal_year, q.quarter FROM dimensions d JOIN projects p ON d.project_id = p.id JOIN quarterly_goals q ON p.quarterly_goal_id = q.id WHERE d.id = ?', [Number(target_id)]);
      goalYear = goal?.goal_year;
      goalQuarter = goal?.quarter;
    }
    if (!canEditQuarter(currentUser, goalYear, goalQuarter)) {
      return NextResponse.json(
        { success: false, error: '过去/未来季度不可编辑, 仅当前季度可编辑' },
        { status: 403 }
      );
    }

    const existing = await queryOne<DetailPanel>(
      'SELECT id FROM detail_panels WHERE target_type = ? AND target_id = ?',
      [target_type, Number(target_id)]
    );

    if (existing) {
      await query(
        'UPDATE detail_panels SET title = ?, content = ?, progress = ? WHERE id = ?',
        [title ?? null, content ?? null, progress ?? null, existing.id]
      );
    } else {
      await query(
        'INSERT INTO detail_panels (target_type, target_id, title, content, progress) VALUES (?, ?, ?, ?, ?)',
        [target_type, Number(target_id), title ?? null, content ?? null, progress ?? null]
      );
    }

    const panel = await queryOne<DetailPanel>(
      'SELECT * FROM detail_panels WHERE target_type = ? AND target_id = ?',
      [target_type, Number(target_id)]
    );

    return NextResponse.json({ success: true, data: panel });
  } catch (err) {
    console.error('PUT /api/detail-panels error:', err);
    return NextResponse.json(
      { success: false, error: '保存详情面板失败' },
      { status: 500 }
    );
  }
}
