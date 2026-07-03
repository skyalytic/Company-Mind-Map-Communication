import { NextResponse } from 'next/server';
import { getCurrentUserFromRequest } from '@/lib/session';
import { POSITION_LABELS } from '@/lib/types';

/**
 * GET /api/auth/me - 获取当前登录用户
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

    return NextResponse.json({
      success: true,
      data: {
        id: user.id,
        alias: user.alias,
        phone: user.phone,
        position: user.position,
        position_label: POSITION_LABELS[user.position],
        department_id: user.department_id,
        department_name: user.department_name,
        avatar_url: user.avatar_url,
        is_dept_head: Boolean(user.is_dept_head),
        is_admin: Boolean(user.is_admin),
        must_change_password: Boolean(user.must_change_password),
      },
    });
  } catch (err) {
    console.error('GET /api/auth/me error:', err);
    return NextResponse.json(
      { success: false, error: '获取用户信息失败' },
      { status: 500 }
    );
  }
}
