import { NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db';
import type { WeeklyProgress } from '@/lib/types';
import { getCurrentUserFromRequest } from '@/lib/session';
import { canEditMindmap, canEditQuarter } from '@/lib/permissions';
import type { Project, Dimension, QuarterlyGoal } from '@/lib/types';

/**
 * GET /api/weekly-progress
 * 查询参数: target_type, target_id, week_label
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const targetType = searchParams.get('target_type');
    const targetId = searchParams.get('target_id');
    const weekLabel = searchParams.get('week_label');

    if (!targetType || !targetId || !weekLabel) {
      return NextResponse.json(
        { success: false, error: '缺少必要参数 target_type/target_id/week_label' },
        { status: 400 }
      );
    }

    const row = await queryOne<WeeklyProgress>(
      'SELECT * FROM weekly_progresses WHERE target_type = ? AND target_id = ? AND week_label = ?',
      [targetType, Number(targetId), weekLabel]
    );

    return NextResponse.json({ success: true, data: row });
  } catch (err) {
    console.error('GET /api/weekly-progress error:', err);
    return NextResponse.json(
      { success: false, error: '获取周进度失败' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/weekly-progress - 更新/创建周进度(UPSERT)
 * body: { target_type, target_id, week_label, card_point?, solution?, summary?, plan_url? }
 */
export async function PUT(request: Request) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    const body = await request.json();
    const { target_type, target_id, week_label, card_point, solution, summary, plan_url } = body;

    if (!target_type || !target_id || !week_label) {
      return NextResponse.json(
        { success: false, error: '缺少必要参数 target_type/target_id/week_label' },
        { status: 400 }
      );
    }

    // 查询节点所属部门和 user_id 以校验权限
    let deptId: number | undefined;
    let authUserId: number | undefined;
    const tableName = target_type === 'goal' ? 'goals' : target_type === 'question' ? 'questions' : null;
    if (!tableName) {
      return NextResponse.json({ success: false, error: '不支持的 target_type' }, { status: 400 });
    }

    const dimRow = await queryOne<{ dimension_id: number }>(
      `SELECT dimension_id FROM ${tableName} WHERE id = ?`,
      [Number(target_id)]
    );
    if (dimRow) {
      const dim = await queryOne<Dimension>('SELECT project_id FROM dimensions WHERE id = ?', [dimRow.dimension_id]);
      if (dim) {
        const proj = await queryOne<Project>('SELECT department_id, user_id FROM projects WHERE id = ?', [dim.project_id]);
        deptId = proj?.department_id || undefined;
        authUserId = proj?.user_id ?? undefined;
      }
    }

    if (!canEditMindmap(currentUser, deptId || 1, authUserId)) {
      return NextResponse.json({ success: false, error: '无编辑权限' }, { status: 403 });
    }

    // 季度权限校验: 非老板/管理员不能编辑过去/未来季度的内容
    if (dimRow) {
      const tableName = target_type === 'goal' ? 'goals' : 'questions';
      const g = await queryOne<QuarterlyGoal>(
        `SELECT q.goal_year, q.quarter FROM ${tableName} n JOIN dimensions d ON n.dimension_id = d.id JOIN projects p ON d.project_id = p.id JOIN quarterly_goals q ON p.quarterly_goal_id = q.id WHERE n.id = ?`,
        [Number(target_id)]
      );
      if (!canEditQuarter(currentUser, g?.goal_year, g?.quarter)) {
        return NextResponse.json({ success: false, error: '过去/未来季度不可编辑, 仅当前季度可编辑' }, { status: 403 });
      }
    }

    const existing = await queryOne<WeeklyProgress>(
      'SELECT id FROM weekly_progresses WHERE target_type = ? AND target_id = ? AND week_label = ?',
      [target_type, Number(target_id), week_label]
    );

    if (existing) {
      await query(
        'UPDATE weekly_progresses SET card_point = ?, solution = ?, summary = ?, plan_url = ? WHERE id = ?',
        [card_point ?? null, solution ?? null, summary ?? null, plan_url ?? null, existing.id]
      );
    } else {
      await query(
        'INSERT INTO weekly_progresses (target_type, target_id, week_label, card_point, solution, summary, plan_url) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [target_type, Number(target_id), week_label, card_point ?? null, solution ?? null, summary ?? null, plan_url ?? null]
      );
    }

    const row = await queryOne<WeeklyProgress>(
      'SELECT * FROM weekly_progresses WHERE target_type = ? AND target_id = ? AND week_label = ?',
      [target_type, Number(target_id), week_label]
    );

    return NextResponse.json({ success: true, data: row });
  } catch (err) {
    console.error('PUT /api/weekly-progress error:', err);
    return NextResponse.json(
      { success: false, error: '保存周进度失败' },
      { status: 500 }
    );
  }
}
