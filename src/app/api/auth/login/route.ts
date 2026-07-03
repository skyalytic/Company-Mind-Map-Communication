import { NextResponse } from 'next/server';
import { queryOne } from '@/lib/db';
import { createSessionToken, SESSION_COOKIE_NAME, SESSION_COOKIE_MAX_AGE } from '@/lib/auth';
import type { User } from '@/lib/types';
import { POSITION_LABELS } from '@/lib/types';

/**
 * POST /api/auth/login - 登录
 * body: { account, password }  account 可以是手机号或花名
 * 返回: { user, must_change_password }
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { account, password } = body;

    if (!account || !password) {
      return NextResponse.json(
        { success: false, error: '请输入账号和密码' },
        { status: 400 }
      );
    }

    const accountTrim = account.trim();

    // 支持手机号或花名登录: 手机号匹配 ^1\d{10}$, 否则按花名匹配
    let user: User | null = null;
    if (/^1\d{10}$/.test(accountTrim)) {
      user = await queryOne<User>(
        `SELECT u.*, d.name AS department_name FROM users u LEFT JOIN departments d ON u.department_id = d.id WHERE u.phone = ?`,
        [accountTrim]
      );
    } else {
      user = await queryOne<User>(
        `SELECT u.*, d.name AS department_name FROM users u LEFT JOIN departments d ON u.department_id = d.id WHERE u.alias = ?`,
        [accountTrim]
      );
    }

    if (!user || user.password !== password) {
      return NextResponse.json(
        { success: false, error: '账号或密码不正确' },
        { status: 401 }
      );
    }

    // 创建 session token
    const mustChangePassword = Boolean(user.must_change_password);
    const token = await createSessionToken(user.id, mustChangePassword);

    const response = NextResponse.json({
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
        is_admin: Boolean(user.is_admin),
        is_dept_head: Boolean(user.is_dept_head),
        must_change_password: mustChangePassword,
      },
    });

    // 设置 HTTP-only cookie
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: SESSION_COOKIE_MAX_AGE,
      path: '/',
    });

    return response;
  } catch (err) {
    console.error('POST /api/auth/login error:', err);
    return NextResponse.json(
      { success: false, error: '登录失败' },
      { status: 500 }
    );
  }
}
