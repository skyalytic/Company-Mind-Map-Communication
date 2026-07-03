/**
 * Session 服务 - Node.js runtime (API 路由和服务端组件使用)
 *
 * 提供 getCurrentUser 等需要数据库访问的函数
 */
import { queryOne } from '@/lib/db';
import { verifySessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';
import type { User } from '@/lib/types';

/** 从 cookie 字符串中提取 session token */
function extractToken(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  const cookies = Object.fromEntries(
    cookieHeader.split(';').map(c => {
      const [k, ...v] = c.trim().split('=');
      return [k, v.join('=')];
    })
  );
  return cookies[SESSION_COOKIE_NAME] || null;
}

/** 验证 token 并返回用户 (Node.js runtime) */
export async function getCurrentUser(cookieHeader: string | null): Promise<User | null> {
  const token = extractToken(cookieHeader);
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  const user = await queryOne<User>(
    `SELECT u.id, u.alias, u.phone, u.position, u.department_id, u.avatar_url,
            u.is_dept_head, u.is_admin, u.must_change_password, u.created_at, u.updated_at,
            d.name AS department_name
     FROM users u
     LEFT JOIN departments d ON u.department_id = d.id
     WHERE u.id = ?`,
    [session.uid]
  );

  return user;
}

/** 服务端组件中获取当前用户 (通过 next/headers) */
export async function getCurrentUserFromHeaders(): Promise<User | null> {
  const { headers } = await import('next/headers');
  const headersList = await headers();
  const cookieHeader = headersList.get('cookie');
  return getCurrentUser(cookieHeader);
}

/** 从 Request 对象获取当前用户 (API 路由) */
export async function getCurrentUserFromRequest(request: Request): Promise<User | null> {
  const cookieHeader = request.headers.get('cookie');
  return getCurrentUser(cookieHeader);
}

/** 要求登录, 否则返回 401 */
export async function requireUser(request: Request): Promise<User> {
  const user = await getCurrentUserFromRequest(request);
  if (!user) {
    throw new Response(JSON.stringify({ success: false, error: '未登录' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return user;
}
