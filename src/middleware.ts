import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifySessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';

/**
 * Middleware - 强制登录 + 强制改密码
 *
 * 规则:
 * 1. 未登录用户只能访问 /login 和 /api/auth/*
 * 2. 已登录但必须改密码的用户只能访问 /change-password 和 /api/auth/*
 * 3. 其他情况放行
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 静态资源放行
  if (
    pathname.startsWith('/_next/') ||
    pathname === '/favicon.ico' ||
    pathname.startsWith('/robots') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // 认证相关 API 和登录页放行
  const isAuthPath = pathname.startsWith('/api/auth/');
  const isLoginPage = pathname === '/login';
  const isChangePasswordPage = pathname === '/change-password';

  if (isAuthPath || isLoginPage) {
    return NextResponse.next();
  }

  // 检查 session
  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = sessionCookie ? await verifySessionToken(sessionCookie) : null;

  // 未登录 -> 重定向到登录页
  if (!session) {
    const loginUrl = new URL('/login', request.url);
    if (pathname !== '/') {
      loginUrl.searchParams.set('redirect', pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  // 已登录但必须改密码 -> 重定向到改密码页
  if (session.mcp && !isChangePasswordPage) {
    return NextResponse.redirect(new URL('/change-password', request.url));
  }

  // 已登录且不需要改密码, 但访问改密码页 -> 重定向到首页
  if (!session.mcp && isChangePasswordPage) {
    return NextResponse.redirect(new URL('/mindmap', request.url));
  }

  return NextResponse.next();
}

export const config = {
  // 匹配所有路径, 排除静态资源
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
