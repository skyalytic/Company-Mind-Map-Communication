import { NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db';
import { getCurrentUserFromRequest } from '@/lib/session';
import { createSessionToken, SESSION_COOKIE_NAME, SESSION_COOKIE_MAX_AGE } from '@/lib/auth';

/**
 * POST /api/auth/change-password - 修改密码(用于强制改密码流程)
 * body: { new_password }
 * 注意: 此接口仅用于首次登录强制改密码场景, 不需要输入旧密码, 但新密码不能与旧密码相同
 */
export async function POST(request: Request) {
  try {
    const user = await getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { new_password } = body;

    if (!new_password) {
      return NextResponse.json(
        { success: false, error: '请输入新密码' },
        { status: 400 }
      );
    }

    if (new_password.length < 6) {
      return NextResponse.json(
        { success: false, error: '新密码至少 6 位' },
        { status: 400 }
      );
    }

    // 查询旧密码, 新密码不能与旧密码相同
    const userWithPassword = await queryOne<{ password: string }>(
      'SELECT password FROM users WHERE id = ?',
      [user.id]
    );
    if (new_password === userWithPassword?.password) {
      return NextResponse.json(
        { success: false, error: '新密码不能与旧密码相同' },
        { status: 400 }
      );
    }

    // 更新密码并清除 must_change_password 标志
    await query(
      'UPDATE users SET password = ?, must_change_password = FALSE WHERE id = ?',
      [new_password, user.id]
    );

    // 重新签发 session (mcp=false)
    const token = await createSessionToken(user.id, false);
    const response = NextResponse.json({ success: true });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: SESSION_COOKIE_MAX_AGE,
      path: '/',
    });

    return response;
  } catch (err) {
    console.error('POST /api/auth/change-password error:', err);
    return NextResponse.json(
      { success: false, error: '修改密码失败' },
      { status: 500 }
    );
  }
}
